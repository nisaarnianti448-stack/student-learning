import { z } from "zod";
import { requireStudent } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/api-response";
import { submitAssessmentSession } from "@/lib/services/assessment.service";

const pendingItemSchema = z.object({
  questionId: z.string().min(1),
  selectedOption: z.enum(["A", "B", "C", "D"]).nullable().optional(),
  durationDeltaSec: z.number().min(0).max(600).optional(),
  opened: z.boolean().optional(),
});

const submitSchema = z
  .object({
    isTimeoutAutoSubmit: z.boolean().optional(),
    pendingItems: z.array(pendingItemSchema).max(40).optional(),
  })
  .optional();

export async function POST(
  request: Request,
  context: { params: Promise<{ sessionId: string }> }
) {
  try {
    const user = await requireStudent();
    const { sessionId } = await context.params;

    const rawText = await request.text();
    let body: unknown = undefined;
    if (rawText.trim().length > 0) {
      body = JSON.parse(rawText);
    }

    const parsed = submitSchema.parse(body);
    const result = await submitAssessmentSession(user.id, sessionId, {
      isTimeoutAutoSubmit: parsed?.isTimeoutAutoSubmit ?? false,
      pendingItems: parsed?.pendingItems,
    });

    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
