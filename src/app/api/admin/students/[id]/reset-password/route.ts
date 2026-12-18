import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/api-response";
import { resetStudentPassword } from "@/lib/services/admin.service";

const resetSchema = z
  .object({
    newPassword: z.string().min(8).max(100).optional(),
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
    const parsed = resetSchema.parse(body);

    const result = await resetStudentPassword(id, parsed?.newPassword);
    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
