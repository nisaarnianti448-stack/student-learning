import ExcelJS from "exceljs";
import fs from "node:fs";
import path from "node:path";

/**
 * Skrip ekstraksi Bank Soal dari workbook Excel:
 * `Kisi-Kisi dan Bank Soal Kompleksitas Algoritma_Revisi.xlsx` -> `data/questions.json`
 *
 * Cara pakai:
 *   npm run extract:questions -- --input "path/to/Kisi-Kisi dan Bank Soal Kompleksitas Algoritma_Revisi.xlsx"
 * Default input:
 *   data/sources/Kisi-Kisi dan Bank Soal Kompleksitas Algoritma_Revisi.xlsx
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
  "data/sources/Kisi-Kisi dan Bank Soal Kompleksitas Algoritma_Revisi.xlsx"
);
const DEFAULT_OUTPUT = path.resolve(process.cwd(), "data/questions.json");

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

function normalizeHeader(h: string): string {
  return h
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

function parseAssessmentType(raw: string, sheetName: string, code: string): ExtractedQuestion["assessmentType"] {
  const s = `${raw} ${sheetName}`.toLowerCase();
  if (s.includes("pretest") || s.includes("pre-test") || code.startsWith("P-")) return "PRETEST";
  if (s.includes("posttest") || s.includes("post-test") || code.startsWith("PO-") || code.startsWith("PT-")) return "POSTTEST";
  if (s.includes("kuis") || s.includes("quiz") || code.startsWith("K-")) return "QUIZ";
  if (s.includes("formatif") || s.includes("formative") || code.startsWith("F-")) return "FORMATIVE";
  throw new Error(`Tidak dapat mengenali assessmentType dari "${raw}" (sheet: "${sheetName}", code: "${code}")`);
}

function parseCategory(raw: string): ExtractedQuestion["category"] {
  const s = raw.toLowerCase();
  if (s.includes("prosedur") || s.includes("perhitungan") || s.includes("pp")) {
    return "PROSEDUR_PERHITUNGAN";
  }
  return "KONSEP_INTERPRETASI";
}

function parseDifficulty(raw: string): { difficulty: ExtractedQuestion["difficulty"]; defaultTime: number } {
  const s = raw.toLowerCase();
  if (s.includes("sulit") || s.includes("hard")) return { difficulty: "SULIT", defaultTime: 70 };
  if (s.includes("sedang") || s.includes("medium")) return { difficulty: "SEDANG", defaultTime: 50 };
  return { difficulty: "MUDAH", defaultTime: 35 };
}

function parseExpertStatus(raw: string): ExtractedQuestion["expertStatus"] {
  const s = raw.toLowerCase();
  if (s.includes("revisi")) return "REVISI";
  if (s.includes("draf") || s.includes("draft")) return "DRAF";
  return "LAYAK";
}

function parseChapterCode(rawChapter: string, indicatorCode: string): string {
  const indMatch = indicatorCode.match(/B(\d)/i);
  if (indMatch) return `B${indMatch[1]}`;
  const chMatch = rawChapter.match(/(\d)/);
  if (chMatch) return `B${chMatch[1]}`;
  throw new Error(`Kode bab tidak valid: chapter="${rawChapter}", indicator="${indicatorCode}"`);
}

function findColumn(headers: Record<string, number>, candidates: string[]): number | undefined {
  for (const cand of candidates) {
    for (const [key, idx] of Object.entries(headers)) {
      if (key === cand || key.includes(cand)) return idx;
    }
  }
  return undefined;
}

function getArgValue(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) return process.argv[idx + 1];
  return undefined;
}

async function main() {
  const inputPath = path.resolve(getArgValue("--input") ?? DEFAULT_INPUT);
  const outputPath = path.resolve(getArgValue("--output") ?? DEFAULT_OUTPUT);

  if (!fs.existsSync(inputPath)) {
    console.error(`[extract-questions] File sumber Excel tidak ditemukan di:\n  ${inputPath}`);
    console.error(
      `Letakkan file Excel di "data/sources/Kisi-Kisi dan Bank Soal Kompleksitas Algoritma_Revisi.xlsx" atau jalankan:\n` +
        `  npm run extract:questions -- --input "C:\\path\\to\\file.xlsx"`
    );
    process.exit(1);
  }

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(inputPath);

  const extracted: ExtractedQuestion[] = [];
  const seenCodes = new Set<string>();

  for (const sheet of workbook.worksheets) {
    // Cari baris header (maks 5 baris awal)
    let headerRowIdx = -1;
    let headers: Record<string, number> = {};

    for (let r = 1; r <= Math.min(5, sheet.rowCount); r++) {
      const row = sheet.getRow(r);
      const map: Record<string, number> = {};
      row.eachCell((cell, colNumber) => {
        const text = normalizeHeader(cellToString(cell.value));
        if (text) map[text] = colNumber;
      });
      if (
        findColumn(map, ["kode_soal", "id_soal", "question_code", "kode"]) !== undefined &&
        findColumn(map, ["pertanyaan", "butir_soal", "soal", "teks_soal", "question"]) !== undefined
      ) {
        headerRowIdx = r;
        headers = map;
        break;
      }
    }

    if (headerRowIdx === -1) {
      continue;
    }

    const colCode = findColumn(headers, ["kode_soal", "id_soal", "question_code", "kode"])!;
    const colType = findColumn(headers, ["jenis_asesmen", "asesmen", "assessment_type", "jenis"]);
    const colChapter = findColumn(headers, ["bab", "chapter"]);
    const colIndicator = findColumn(headers, ["kode_indikator", "indikator", "indicator"]);
    const colCategory = findColumn(headers, ["kategori_soal", "kategori", "category"]);
    const colDifficulty = findColumn(headers, ["tingkat_kesulitan", "kesulitan", "difficulty"]);
    const colTime = findColumn(headers, ["waktu_acuan", "waktu", "reference_time", "durasi_acuan"]);
    const colPosition = findColumn(headers, ["posisi_asesmen_tetap", "posisi_tetap", "posisi", "fixed_position", "no_urut", "nomor"]);
    const colPacket = findColumn(headers, ["paket_formatif", "paket", "formative_packet"]);
    const colStatus = findColumn(headers, ["status_ahli", "status_validasi", "expert_status"]);
    const colVersion = findColumn(headers, ["versi", "version"]);
    const colText = findColumn(headers, ["pertanyaan", "butir_soal", "teks_soal", "soal", "question"])!;
    const colOptA = findColumn(headers, ["opsi_a", "pilihan_a", "jawaban_a", "a"]);
    const colOptB = findColumn(headers, ["opsi_b", "pilihan_b", "jawaban_b", "b"]);
    const colOptC = findColumn(headers, ["opsi_c", "pilihan_c", "jawaban_c", "c"]);
    const colOptD = findColumn(headers, ["opsi_d", "pilihan_d", "jawaban_d", "d"]);
    const colKey = findColumn(headers, ["kunci_jawaban", "kunci", "correct_option", "jawaban_benar"]);
    const colExplanation = findColumn(headers, ["pembahasan", "penjelasan", "explanation", "rasional"]);

    let autoPos = 1;
    for (let r = headerRowIdx + 1; r <= sheet.rowCount; r++) {
      const row = sheet.getRow(r);
      const code = cellToString(row.getCell(colCode).value);
      const questionText = cellToString(row.getCell(colText).value);
      if (!code || !questionText || seenCodes.has(code)) continue;

      const indicatorRaw = colIndicator ? cellToString(row.getCell(colIndicator).value) : "";
      const indicatorMatch = indicatorRaw.match(/B\d-I\d/i);
      const indicatorCode = indicatorMatch ? indicatorMatch[0].toUpperCase() : indicatorRaw.toUpperCase();
      if (!indicatorCode) continue;

      const chapterRaw = colChapter ? cellToString(row.getCell(colChapter).value) : "";
      const chapterCode = parseChapterCode(chapterRaw, indicatorCode);
      const assessmentType = parseAssessmentType(
        colType ? cellToString(row.getCell(colType).value) : "",
        sheet.name,
        code
      );
      const category = parseCategory(colCategory ? cellToString(row.getCell(colCategory).value) : "");
      const { difficulty, defaultTime } = parseDifficulty(
        colDifficulty ? cellToString(row.getCell(colDifficulty).value) : ""
      );

      const timeRaw = colTime ? parseInt(cellToString(row.getCell(colTime).value), 10) : NaN;
      const referenceTimeSec = Number.isFinite(timeRaw) && timeRaw > 0 ? timeRaw : defaultTime;

      const posRaw = colPosition ? parseInt(cellToString(row.getCell(colPosition).value), 10) : NaN;
      const fixedPosition = Number.isFinite(posRaw) && posRaw > 0 ? posRaw : autoPos;
      autoPos++;

      let formativePacket: number | null = null;
      if (assessmentType === "FORMATIVE" && colPacket) {
        const pMatch = cellToString(row.getCell(colPacket).value).match(/(\d)/);
        formativePacket = pMatch ? parseInt(pMatch[1], 10) : 1;
      }

      const expertStatus = parseExpertStatus(colStatus ? cellToString(row.getCell(colStatus).value) : "LAYAK");
      const version = (colVersion ? cellToString(row.getCell(colVersion).value) : "") || "1.0";

      const keyRaw = (colKey ? cellToString(row.getCell(colKey).value) : "A").toUpperCase();
      const keyMatch = keyRaw.match(/[ABCD]/);
      const correctOption = (keyMatch ? keyMatch[0] : "A") as "A" | "B" | "C" | "D";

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
        options: {
          A: colOptA ? cellToString(row.getCell(colOptA).value) : "",
          B: colOptB ? cellToString(row.getCell(colOptB).value) : "",
          C: colOptC ? cellToString(row.getCell(colOptC).value) : "",
          D: colOptD ? cellToString(row.getCell(colOptD).value) : "",
        },
        correctOption,
        explanation: colExplanation ? cellToString(row.getCell(colExplanation).value) : "",
      });
      seenCodes.add(code);
    }
  }

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(
    outputPath,
    JSON.stringify({ extractedAt: new Date().toISOString(), count: extracted.length, questions: extracted }, null, 2),
    "utf-8"
  );

  const byType = extracted.reduce<Record<string, number>>((acc, q) => {
    acc[q.assessmentType] = (acc[q.assessmentType] ?? 0) + 1;
    return acc;
  }, {});

  console.log(`[extract-questions] Berhasil mengekstrak ${extracted.length} soal -> ${outputPath}`);
  console.log(`[extract-questions] Distribusi:`, byType);
}

main().catch((err) => {
  console.error("[extract-questions] Gagal:", err);
  process.exit(1);
});
