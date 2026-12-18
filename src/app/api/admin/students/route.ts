import { requireAdmin } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/api-response";
import { getAdminStudentsList } from "@/lib/services/admin.service";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") ?? undefined;
    const students = await getAdminStudentsList({ search });
    return ok({ students, count: students.length });
  } catch (err) {
    return handleApiError(err);
  }
}
