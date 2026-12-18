import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { AppError, handleApiError, ok } from "@/lib/api-response";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      throw new AppError(401, "UNAUTHORIZED", "Tidak ada sesi aktif.");
    }

    if (user.role === "ADMIN") {
      return ok({
        user,
        pretestStatus: null,
        posttestStatus: null,
      });
    }

    const [submittedPre, latestPre, submittedPost, latestPost] = await Promise.all([
      prisma.assessmentSession.findFirst({
        where: { userId: user.id, assessmentType: "PRETEST", status: "SUBMITTED" },
        select: { status: true },
      }),
      prisma.assessmentSession.findFirst({
        where: { userId: user.id, assessmentType: "PRETEST" },
        orderBy: { startedAt: "desc" },
        select: { status: true },
      }),
      prisma.assessmentSession.findFirst({
        where: { userId: user.id, assessmentType: "POSTTEST", status: "SUBMITTED" },
        select: { status: true },
      }),
      prisma.assessmentSession.findFirst({
        where: { userId: user.id, assessmentType: "POSTTEST" },
        orderBy: { startedAt: "desc" },
        select: { status: true },
      }),
    ]);

    return ok({
      user,
      pretestStatus: (submittedPre ?? latestPre)?.status ?? null,
      posttestStatus: (submittedPost ?? latestPost)?.status ?? null,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
