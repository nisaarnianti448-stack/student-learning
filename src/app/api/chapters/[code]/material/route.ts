import { requireStudent } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/api-response";
import { getChapterMaterialData } from "@/lib/services/learning-path.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const user = await requireStudent();
    const { code } = await context.params;
    const data = await getChapterMaterialData(user.id, code);
    return ok(data);
  } catch (err) {
    return handleApiError(err);
  }
}
