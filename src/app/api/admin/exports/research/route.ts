import { requireAdmin } from "@/lib/auth";
import { AppError, handleApiError } from "@/lib/api-response";
import {
  generateResearchCsv,
  generateResearchWorkbookBuffer,
  type ResearchSheetKey,
} from "@/lib/services/export.service";

const VALID_SHEETS = new Set<ResearchSheetKey>([
  "prepost",
  "mastery",
  "fuzzy",
  "responses",
]);

function dateStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const format = (searchParams.get("format") ?? "xlsx").toLowerCase();

    if (format === "csv") {
      const sheet = (searchParams.get("sheet") ?? "prepost").toLowerCase() as ResearchSheetKey;
      if (!VALID_SHEETS.has(sheet)) {
        throw new AppError(
          400,
          "INVALID_SHEET",
          "Parameter sheet harus salah satu dari: prepost, mastery, fuzzy, responses."
        );
      }

      const { csv } = await generateResearchCsv(sheet);
      const filename = `riset-${sheet}-${dateStamp()}.csv`;

      return new Response(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Cache-Control": "no-store",
        },
      });
    }

    if (format !== "xlsx") {
      throw new AppError(400, "INVALID_FORMAT", "Parameter format harus xlsx atau csv.");
    }

    const buffer = await generateResearchWorkbookBuffer();
    const filename = `data-penelitian-kompleksitas-algoritma-${dateStamp()}.xlsx`;

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
