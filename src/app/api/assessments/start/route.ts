import { z } from "zod";
import { requireStudent } from "@/lib/auth";
import { AppError, handleApiError, ok } from "@/lib/api-response";
import { startOrResumeAssessment } from "@/lib/services/assessment.service";

const startAssessmentSchema = z.object({
  assessmentType: z.enum(["PRETEST", "QUIZ", "FORMATIVE", "POSTTEST"]),
  chapterCode: z.string().trim().min(2).max(10).optional(),
});

export async function POST(request: Request) {
  try {
    const user = await requireStudent();
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      throw new AppError(400, "INVALID_JSON", "Body permintaan harus berupa JSON valid.");
    }

    const input = startAssessmentSchema.parse(body);
    const session = await startOrResumeAssessment(user.id, input);

    return ok(session);
  } catch (err) {
    return handleApiError(err);
  }
}
