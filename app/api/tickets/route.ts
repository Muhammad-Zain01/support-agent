import { createRecord, listRecords } from "@/lib/database";
import { ticketInput } from "@/lib/models";
import { apiError } from "@/lib/http";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export function GET() {
  try {
    return Response.json(listRecords("tickets"));
  } catch (error) {
    return apiError(error);
  }
}
export async function POST(request: Request) {
  try {
    return Response.json(
      createRecord("tickets", ticketInput.parse(await request.json())),
      { status: 201 },
    );
  } catch (error) {
    return apiError(error);
  }
}
