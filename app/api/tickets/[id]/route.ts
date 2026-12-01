import { updateRecord } from "@/lib/database";
import { ticketInput } from "@/lib/models";
import { apiError } from "@/lib/http";
import { z } from "zod";
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const patch = z.record(z.string(), z.unknown()).parse(await request.json());
    const result = updateRecord("tickets", id, patch, ticketInput.parse);
    return result
      ? Response.json(result)
      : Response.json({ error: "Ticket not found" }, { status: 404 });
  } catch (error) {
    return apiError(error);
  }
}
