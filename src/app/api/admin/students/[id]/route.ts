import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { AppError, handleApiError, ok } from "@/lib/api-response";
import { getAdminStudentDetail } from "@/lib/services/admin.service";

const updateNotesSchema = z.object({
  fieldNotes: z.string().max(2000).nullable(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const student = await getAdminStudentDetail(id);
    return ok(student);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      throw new AppError(400, "INVALID_JSON", "Body permintaan harus berupa JSON valid.");
    }

    const input = updateNotesSchema.parse(body);

    const existing = await prisma.user.findFirst({
      where: { id, role: "STUDENT" },
      select: { id: true },
    });
    if (!existing) {
      throw new AppError(404, "STUDENT_NOT_FOUND", "Data mahasiswa tidak ditemukan.");
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { fieldNotes: input.fieldNotes },
      select: { id: true, fieldNotes: true, updatedAt: true },
    });

    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
