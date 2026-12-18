import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { AppError, handleApiError, ok } from "@/lib/api-response";
import { closeLearningPhaseGlobally } from "@/lib/services/admin.service";

const closePhaseSchema = z.object({
  confirm: z.literal(true, {
    error: "Konfirmasi ganda (confirm: true) diperlukan untuk menutup tahap pembelajaran.",
  }),
});

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      throw new AppError(400, "INVALID_JSON", "Body permintaan harus berupa JSON valid.");
    }

    closePhaseSchema.parse(body);
    const result = await closeLearningPhaseGlobally(admin.id);
    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
