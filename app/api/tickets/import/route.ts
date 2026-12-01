import { z } from "zod";
import { ticketInput } from "@/lib/models";
import { importTickets } from "@/lib/database";
import { apiError } from "@/lib/http";
const legacy = ticketInput.safeExtend({
  id: z.string().regex(/^TK-[a-zA-Z0-9-]+$/),
  createdAt: z.iso.datetime(),
});
export async function POST(request: Request) {
  try {
    return Response.json(
      importTickets(
        z
          .array(legacy)
          .max(5000)
          .parse(await request.json())
          .filter((ticket) => !/^TK-100[1-7]$/.test(ticket.id)),
      ),
    );
  } catch (error) {
    return apiError(error);
  }
}
