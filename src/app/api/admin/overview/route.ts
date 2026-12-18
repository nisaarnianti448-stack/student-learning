import { requireAdmin } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/api-response";
import { getAdminDashboardOverview } from "@/lib/services/admin.service";

export async function GET() {
  try {
    await requireAdmin();
    const overview = await getAdminDashboardOverview();
    return ok(overview);
  } catch (err) {
    return handleApiError(err);
  }
}
