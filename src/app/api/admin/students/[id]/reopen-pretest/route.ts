import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/api-response";
import { reopenStudentPretest } from "@/lib/services/admin.service";

const reopenSchema = z
  .object({
    extraMinutes: z.number().int().min(5).max(180).optional(),
  })
  .optional();

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const rawText = await request.text();
    const body = rawText.trim() ? JSON.parse(rawText) : undefined;
    const parsed = reopenSchema.parse(body);

    const result = await reopenStudentPretest(id, parsed?.extraMinutes);
    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
