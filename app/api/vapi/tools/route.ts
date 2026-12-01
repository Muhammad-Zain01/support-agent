import { z } from "zod";
import { createRecord, getBusiness, toolResult } from "@/lib/database";
import { leadInput, ticketInput } from "@/lib/models";
import { apiError } from "@/lib/http";
export const runtime = "nodejs";
const envelope = z.object({
  message: z.object({
    type: z.literal("tool-calls"),
    toolCallList: z
      .array(
        z.object({
          id: z.string().min(1).max(200),
          function: z.object({
            name: z.string(),
            arguments: z.unknown().optional(),
          }),
        }),
      )
      .min(1)
      .max(20),
  }),
});
export async function POST(request: Request) {
  try {
    const { message } = envelope.parse(await request.json());
    const results = message.toolCallList.map((call) => {
      try {
        const input =
          typeof call.function.arguments === "string"
            ? JSON.parse(call.function.arguments)
            : call.function.arguments;
        let result: string;
        switch (call.function.name) {
          case "get_business_info":
            result = JSON.stringify(getBusiness());
            break;
          case "create_ticket": {
            const data = ticketInput.parse(input);
            result = toolResult(`create_ticket:${call.id}`, () =>
              createRecord("tickets", data),
            );
            break;
          }
          case "create_lead": {
            const data = leadInput.parse(input);
            result = toolResult(`create_lead:${call.id}`, () =>
              createRecord("leads", data),
            );
            break;
          }
          default:
            result = JSON.stringify({ error: "Unknown tool" });
        }
        return { toolCallId: call.id, result };
      } catch (error) {
        const message =
          error instanceof z.ZodError
            ? error.issues
                .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
                .join("; ")
            : "Tool failed. Check the arguments and retry.";
        return {
          toolCallId: call.id,
          result: JSON.stringify({ error: message }),
        };
      }
    });
    return Response.json({ results });
  } catch (error) {
    return apiError(error);
  }
}
