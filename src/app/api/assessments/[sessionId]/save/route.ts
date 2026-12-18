import { z } from "zod";
import { requireStudent } from "@/lib/auth";
import { AppError, handleApiError, ok } from "@/lib/api-response";
import { saveAssessmentProgress } from "@/lib/services/assessment.service";

const saveItemSchema = z.object({
  questionId: z.string().min(1),
  selectedOption: z.enum(["A", "B", "C", "D"]).nullable().optional(),
  durationDeltaSec: z.number().min(0).max(600).optional(),
  opened: z.boolean().optional(),
});

const savePayloadSchema = z.object({
  items: z.array(saveItemSchema).min(1).max(40),
});

async function handleSave(
  request: Request,
  context: { params: Promise<{ sessionId: string }> }
) {
  try {
    const user = await requireStudent();
    const { sessionId } = await context.params;

    const rawText = await request.text();
    let body: unknown = null;
    try {
      body = rawText ? JSON.parse(rawText) : null;
    } catch {
      body = null;
    }

    if (!body || typeof body !== "object") {
      throw new AppError(400, "INVALID_JSON", "Payload auto-save harus berupa JSON valid.");
    }

    const parsed = savePayloadSchema.parse(body);
    const result = await saveAssessmentProgress(user.id, sessionId, parsed.items);

    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ sessionId: string }> }
) {
  return handleSave(request, context);
}

/**
 * Mendukung POST agar `navigator.sendBeacon('/api/assessments/[sessionId]/save', blob)`
 * saat tab disembunyikan/ditutup bekerja tanpa error method-not-allowed.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ sessionId: string }> }
) {
  return handleSave(request, context);
}
