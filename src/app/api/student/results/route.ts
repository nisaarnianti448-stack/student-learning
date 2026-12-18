import { requireStudent } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/api-response";
import { getStudentResultsData } from "@/lib/services/learning-path.service";

export async function GET() {
  try {
    const user = await requireStudent();
    const data = await getStudentResultsData(user.id);
    return ok(data);
  } catch (err) {
    return handleApiError(err);
  }
}
