import ExcelJS from "exceljs";
import fs from "node:fs";
import path from "node:path";

/**
 * Skrip ekstraksi Bank Soal & Master Indikator dari workbook Excel resmi:
 * `data/source/Kisi-Kisi dan Bank Soal Kompleksitas Algoritma_Revisi.xlsx`
 *   -> `data/questions.json` (288 butir: 36 Pretest, 36 Kuis, 36 Posttest, 180 Formatif)
 *   -> menyelaraskan `data/chapters-indicators.json` (6 bab & 18 indikator dari sheet `Indikator`)
 *
 * Cara pakai:
 *   npm run extract:questions
 *   npm run extract:questions -- --input "path/to/file.xlsx"
 */

export interface ExtractedQuestion {
  code: string;
  assessmentType: "PRETEST" | "QUIZ" | "FORMATIVE" | "POSTTEST";
  chapterCode: string;
  indicatorCode: string;
  category: "KONSEP_INTERPRETASI" | "PROSEDUR_PERHITUNGAN";
  difficulty: "MUDAH" | "SEDANG" | "SULIT";
  referenceTimeSec: number;
  fixedPosition: number;
  formativePacket: number | null;
  expertStatus: "DRAF" | "LAYAK" | "REVISI";
  version: string;
  questionText: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  correctOption: "A" | "B" | "C" | "D";
  explanation: string;
}

const DEFAULT_INPUT = path.resolve(
  process.cwd(),
  "data/source/Kisi-Kisi dan Bank Soal Kompleksitas Algoritma_Revisi.xlsx"
);
const DEFAULT_OUTPUT = path.resolve(process.cwd(), "data/questions.json");
const CHAPTERS_FILE = path.resolve(process.cwd(), "data/chapters-indicators.json");

function cellToString(val: ExcelJS.CellValue): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "string") return val.trim();
  if (typeof val === "number" || typeof val === "boolean") return String(val).trim();
  if (typeof val === "object") {
    if ("richText" in val && Array.isArray(val.richText)) {
      return val.richText.map((r) => r.text).join("").trim();
    }
    if ("result" in val && val.result !== undefined) {
      return String(val.result).trim();
    }
    if ("text" in val && typeof val.text === "string") {
      return val.text.trim();
    }
  }
  return String(val).trim();
}

function parseAssessmentType(raw: string, code: string): ExtractedQuestion["assessmentType"] {
  const s = raw.toLowerCase();
  if (s.includes("pretest") || code.startsWith("P-")) return "PRETEST";
  if (s.includes("posttest") || code.startsWith("PT-") || code.startsWith("PO-")) return "POSTTEST";
  if (s.includes("kuis") || s.includes("quiz") || code.startsWith("K-")) return "QUIZ";
  if (s.includes("formatif") || s.includes("formative") || code.startsWith("F-")) return "FORMATIVE";
  throw new Error(`Tidak dapat mengenali jenis asesmen: "${raw}" (code=${code})`);
}

function parseCategory(raw: string): ExtractedQuestion["category"] {
  const s = raw.toLowerCase();
  if (s.includes("prosedur") || s.includes("perhitungan")) {
    return "PROSEDUR_PERHITUNGAN";
  }
  return "KONSEP_INTERPRETASI";
}

function parseDifficulty(raw: string): { difficulty: ExtractedQuestion["difficulty"]; defaultTime: number } {
  const s = raw.toLowerCase();
  if (s.includes("sulit")) return { difficulty: "SULIT", defaultTime: 70 };
  if (s.includes("sedang")) return { difficulty: "SEDANG", defaultTime: 50 };
  return { difficulty: "MUDAH", defaultTime: 35 };
}

function parseExpertStatus(raw: string): ExtractedQuestion["expertStatus"] {
  const s = raw.toLowerCase();
  if (s.includes("layak")) return "LAYAK";
  if (s.includes("revisi")) return "REVISI";
  return "DRAF";
}

function getArgValue(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) return process.argv[idx + 1];
  return undefined;
}

function syncChaptersFromIndicatorSheet(wb: ExcelJS.Workbook) {
  const ws = wb.getWorksheet("Indikator");
  if (!ws) return;

  // Pertahankan conceptSummary yang sudah ada jika file sudah tersedia
  const existingConceptByCode = new Map<string, string>();
  if (fs.existsSync(CHAPTERS_FILE)) {
    const prev = JSON.parse(fs.readFileSync(CHAPTERS_FILE, "utf-8")) as {
      chapters?: Array<{ code: string; conceptSummary?: string }>;
    };
    for (const ch of prev.chapters ?? []) {
      if (ch.conceptSummary) existingConceptByCode.set(ch.code, ch.conceptSummary);
    }
  }

  const chaptersMap = new Map<
    number,
    {
      number: number;
      code: string;
      title: string;
      conceptSummary: string;
      indicators: Array<{
        code: string;
        orderIndex: number;
        subchapter: string;
        description: string;
        rpsMeeting: string;
      }>;
    }
  >();

  for (let r = 6; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    const babNum = parseInt(cellToString(row.getCell(1).value), 10);
    const indCode = cellToString(row.getCell(5).value).toUpperCase();
    if (!Number.isFinite(babNum) || !indCode.match(/^B\d-I\d$/)) continue;

    const chapterCode = `B${babNum}`;
    const title = cellToString(row.getCell(2).value);
    const rpsMeeting = cellToString(row.getCell(3).value);
    const subchapter = cellToString(row.getCell(4).value);
    const description = cellToString(row.getCell(6).value);
    const orderIndex = parseInt(indCode.slice(-1), 10);

    if (!chaptersMap.has(babNum)) {
      chaptersMap.set(babNum, {
        number: babNum,
        code: chapterCode,
        title,
        conceptSummary:
          existingConceptByCode.get(chapterCode) ??
          `Ringkasan konsep ${title}.`,
        indicators: [],
      });
    }

    chaptersMap.get(babNum)!.indicators.push({
      code: indCode,
      orderIndex,
      subchapter,
      description,
      rpsMeeting,
    });
  }

  const chapters = Array.from(chaptersMap.values())
    .sort((a, b) => a.number - b.number)
    .map((ch) => ({
      ...ch,
      indicators: ch.indicators.sort((a, b) => a.orderIndex - b.orderIndex),
    }));

  if (chapters.length === 6) {
    fs.writeFileSync(CHAPTERS_FILE, JSON.stringify({ chapters }, null, 2), "utf-8");
    console.log(
      `[extract-questions] Menyelaraskan ${chapters.length} bab & ` +
        `${chapters.reduce((s, c) => s + c.indicators.length, 0)} indikator -> ${CHAPTERS_FILE}`
    );
  }
}

function buildFormativePositionMap(wb: ExcelJS.Workbook): Map<string, { packet: number; position: number }> {
  const map = new Map<string, { packet: number; position: number }>();
  const ws = wb.getWorksheet("Kisi Formatif Adaptif");
  if (!ws) return map;

  for (let r = 6; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    const id = cellToString(row.getCell(7).value);
    if (!id) continue;
    const packet = parseInt(cellToString(row.getCell(8).value), 10);
    const position = parseInt(cellToString(row.getCell(9).value), 10);
    if (Number.isFinite(packet) && Number.isFinite(position)) {
      map.set(id, { packet, position });
    }
  }
  return map;
}

async function main() {
  const inputPath = path.resolve(getArgValue("--input") ?? DEFAULT_INPUT);
  const outputPath = path.resolve(getArgValue("--output") ?? DEFAULT_OUTPUT);

  if (!fs.existsSync(inputPath)) {
    console.error(`[extract-questions] File sumber Excel tidak ditemukan di:\n  ${inputPath}`);
    process.exit(1);
  }

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(inputPath);

  syncChaptersFromIndicatorSheet(workbook);
  const formativePosMap = buildFormativePositionMap(workbook);

  const bankSheet = workbook.getWorksheet("Bank Soal");
  if (!bankSheet) {
    throw new Error('Sheet "Bank Soal" tidak ditemukan pada workbook Excel.');
  }

  const extracted: ExtractedQuestion[] = [];
  const seenCodes = new Set<string>();

  for (let r = 6; r <= bankSheet.rowCount; r++) {
    const row = bankSheet.getRow(r);
    const code = cellToString(row.getCell(1).value);
    const questionText = cellToString(row.getCell(5).value);
    if (!code || !questionText || seenCodes.has(code)) continue;

    const assessmentType = parseAssessmentType(cellToString(row.getCell(2).value), code);
    const babNum = parseInt(cellToString(row.getCell(3).value), 10);
    const indicatorCode = cellToString(row.getCell(4).value).toUpperCase();
    const chapterCode = Number.isFinite(babNum)
      ? `B${babNum}`
      : indicatorCode.slice(0, 2);

    const optA = cellToString(row.getCell(6).value);
    const optB = cellToString(row.getCell(7).value);
    const optC = cellToString(row.getCell(8).value);
    const optD = cellToString(row.getCell(9).value);

    const keyRaw = cellToString(row.getCell(10).value).toUpperCase();
    const keyMatch = keyRaw.match(/[ABCD]/);
    if (!keyMatch) {
      throw new Error(`Kunci jawaban tidak valid untuk soal ${code}: "${keyRaw}"`);
    }
    const correctOption = keyMatch[0] as "A" | "B" | "C" | "D";

    const explanation = cellToString(row.getCell(11).value);
    const category = parseCategory(cellToString(row.getCell(12).value));
    const { difficulty, defaultTime } = parseDifficulty(cellToString(row.getCell(13).value));

    const timeVal = parseInt(cellToString(row.getCell(14).value), 10);
    const referenceTimeSec = Number.isFinite(timeVal) && timeVal > 0 ? timeVal : defaultTime;

    const packetRaw = parseInt(cellToString(row.getCell(20).value), 10);
    const posRaw = parseInt(cellToString(row.getCell(21).value), 10);

    let formativePacket: number | null = null;
    let fixedPosition = Number.isFinite(posRaw) && posRaw > 0 ? posRaw : 1;

    if (assessmentType === "FORMATIVE") {
      const fromKisi = formativePosMap.get(code);
      formativePacket = Number.isFinite(packetRaw)
        ? packetRaw
        : (fromKisi?.packet ?? 1);
      if (fromKisi?.position) {
        fixedPosition = fromKisi.position;
      } else {
        const numSuffix = parseInt(code.slice(-2), 10);
        fixedPosition = Number.isFinite(numSuffix) ? ((numSuffix - 1) % 5) + 1 : 1;
      }
    }

    const expertStatus = parseExpertStatus(cellToString(row.getCell(22).value));
    const version = cellToString(row.getCell(23).value) || "1.0";

    extracted.push({
      code,
      assessmentType,
      chapterCode,
      indicatorCode,
      category,
      difficulty,
      referenceTimeSec,
      fixedPosition,
      formativePacket,
      expertStatus,
      version,
      questionText,
      options: { A: optA, B: optB, C: optC, D: optD },
      correctOption,
      explanation,
    });
    seenCodes.add(code);
  }

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(
    outputPath,
    JSON.stringify(
      {
        sourceFile: path.basename(inputPath),
        extractedAt: new Date().toISOString(),
        count: extracted.length,
        questions: extracted,
      },
      null,
      2
    ),
    "utf-8"
  );

  const byType = extracted.reduce<Record<string, number>>((acc, q) => {
    acc[q.assessmentType] = (acc[q.assessmentType] ?? 0) + 1;
    return acc;
  }, {});
  const byStatus = extracted.reduce<Record<string, number>>((acc, q) => {
    acc[q.expertStatus] = (acc[q.expertStatus] ?? 0) + 1;
    return acc;
  }, {});

  console.log(`[extract-questions] Berhasil mengekstrak ${extracted.length} soal -> ${outputPath}`);
  console.log(`[extract-questions] Distribusi asesmen:`, byType);
  console.log(`[extract-questions] Distribusi status ahli:`, byStatus);
}

main().catch((err) => {
  console.error("[extract-questions] Gagal:", err);
  process.exit(1);
});
