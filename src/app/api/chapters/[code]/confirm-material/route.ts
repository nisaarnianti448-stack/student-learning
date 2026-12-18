import { requireStudent } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/api-response";
import { confirmChapterMaterial } from "@/lib/services/learning-path.service";

export async function POST(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const user = await requireStudent();
    const { code } = await context.params;
    const result = await confirmChapterMaterial(user.id, code);
    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
