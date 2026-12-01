import { getBusiness, saveBusiness } from "@/lib/database";
import { businessInput } from "@/lib/models";
import { apiError } from "@/lib/http";
export const dynamic = "force-dynamic";
export function GET() {
  try {
    return Response.json(getBusiness());
  } catch (error) {
    return apiError(error);
  }
}
export async function PUT(request: Request) {
  try {
    return Response.json(
      saveBusiness(businessInput.parse(await request.json())),
    );
  } catch (error) {
    return apiError(error);
  }
}
