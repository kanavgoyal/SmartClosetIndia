import { NextRequest } from "next/server";
import { requireCurrentUser } from "@/lib/auth/session";
import { getClothingTaggingService } from "@/features/wardrobe/tagging-provider";
import { clothingTaggingRequestSchema } from "@/features/wardrobe/tagging";
import { jsonError, jsonSuccess } from "@/lib/api-response";

export async function POST(request: NextRequest) {
  try {
    await requireCurrentUser();
    const body = await request.json();
    const parsed = clothingTaggingRequestSchema.safeParse(body);

    if (!parsed.success) {
      return jsonError("Tag suggestion request is invalid.", 400, {
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
    }

    const service = getClothingTaggingService();
    const suggestion = await service.suggestTags(parsed.data);

    return jsonSuccess({ suggestion });
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return jsonError("Unauthorized", 401);
    }

    return jsonError("Tag suggestion failed.", 500);
  }
}
