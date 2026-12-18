import fs from "node:fs";
import path from "node:path";

/**
 * Skrip ekstraksi Materi & 18 Paket Bantuan + 54 Latihan Mandiri dari bahan ajar Markdown resmi:
 * `data/source/materi-kompleksitas-algoritma.md` -> `data/materials.json`
 *
 * Sekaligus menyelaraskan `conceptSummary` 6 bab pada `data/chapters-indicators.json`.
 *
 * Cara pakai:
 *   npm run extract:materials
 *   npm run extract:materials -- --input "path/to/materi-kompleksitas-algoritma.md"
 */

export interface SupportPackageSection {
  indicatorCode: string;
  title: string;
  explanationMarkdown: string;
  pseudocode?: string;
  exampleCode: string;
  exampleMarkdown: string;
}

export interface SupportPackageContent {
  conceptSummary: string;
  sections: SupportPackageSection[];
  keyTakeawayTitle: string;
  keyTakeawayMarkdown: string;
  referenceNote: string;
}

export interface ExtractedPracticeExercise {
  code: string;
  indicatorCode: string;
  orderIndex: number;
  questionText: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  correctOption: "A" | "B" | "C" | "D";
  explanation: string;
  feedback?: string;
}

export interface ExtractedSupportPackage {
  code: string;
  chapterCode: string;
  packageType: "REMEDIAL" | "REINFORCEMENT" | "ADVANCE";
  content: SupportPackageContent;
  practiceExercises: ExtractedPracticeExercise[];
}

const DEFAULT_INPUT = path.resolve(
  process.cwd(),
  "data/source/materi-kompleksitas-algoritma.md"
);
const DEFAULT_OUTPUT = path.resolve(process.cwd(), "data/materials.json");
const CHAPTERS_FILE = path.resolve(process.cwd(), "data/chapters-indicators.json");

function getArgValue(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) return process.argv[idx + 1];
  return undefined;
}

/**
 * Normalisasi kode indikator yang terkonversi dari PDF/OCR (`B1-11` -> `B1-I1`)
 * agar 100% konsisten dengan `B1-I1..B6-I3` pada database & Excel bank soal.
 */
function normalizeIndicatorCode(raw: string): string {
  return raw.replace(/\bB([1-6])-[I1]([1-3])\b/g, "B$1-I$2");
}

function stripBlockquotePrefix(block: string): string {
  return block
    .split("\n")
    .map((line) => line.replace(/^>\s?/, ""))
    .join("\n")
    .trim();
}

function parseExercisesSection(lampiranText: string): Map<string, ExtractedPracticeExercise[]> {
  const byPackage = new Map<string, ExtractedPracticeExercise[]>();

  // Pisahkan tiap blok paket: ### Bab X — Paket <Nama> (`B#-R`)
  const pkgHeaderRegex = /^###\s+Bab\s+\d+\s+[—-]\s+Paket\s+\w+\s+\(`(B[1-6]-[RNA])`\)\s*$/gm;
  const matches = Array.from(lampiranText.matchAll(pkgHeaderRegex));

  for (let i = 0; i < matches.length; i++) {
    const pkgCode = matches[i][1];
    const startIdx = matches[i].index! + matches[i][0].length;
    const endIdx = i + 1 < matches.length ? matches[i + 1].index! : lampiranText.length;
    const chunk = lampiranText.slice(startIdx, endIdx).trim();

    // Pisahkan bagian soal dan bagian kunci/pembahasan
    const keyHeaderMatch = chunk.match(/\*\*Kunci dan pembahasan latihan:\*\*/i);
    const questionsPart = keyHeaderMatch ? chunk.slice(0, keyHeaderMatch.index!).trim() : chunk;
    const keysPart = keyHeaderMatch
      ? chunk.slice(keyHeaderMatch.index! + keyHeaderMatch[0].length).trim()
      : "";

    // Parse 3 latihan (L1, L2, L3)
    const qRegex =
      /\*\*(B[1-6]-[RNA]-L([1-3]))\*\*\s*\(indikator\s+(B[1-6]-[I1][1-3])\)\.\s*([\s\S]*?)(?=\*\*B[1-6]-[RNA]-L[1-3]\*\*|$)/g;
    const qMatches = Array.from(questionsPart.matchAll(qRegex));

    // Parse 3 kunci & pembahasan: `1. **A.** ...`
    const keyMap = new Map<number, { correctOption: "A" | "B" | "C" | "D"; explanation: string }>();
    const keyRegex = /^([1-3])\.\s+\*\*([ABCD])\.\*\*\s*(.+)$/gm;
    for (const km of keysPart.matchAll(keyRegex)) {
      const idx = parseInt(km[1], 10);
      const opt = km[2] as "A" | "B" | "C" | "D";
      const explanation = normalizeIndicatorCode(km[3].trim());
      keyMap.set(idx, { correctOption: opt, explanation });
    }

    // Parse umpan balik opsional (khusus paket Remedial)
    const feedbackByOrder = new Map<number, string>();
    const fbMatch = keysPart.match(/^>\s*\*\*Umpan balik\s+([^:*]+):\*\*\s*([\s\S]*?)(?=\n---|\n###|$)/m);
    if (fbMatch) {
      const targetSpec = fbMatch[1].trim();
      const fbText = normalizeIndicatorCode(
        stripBlockquotePrefix(fbMatch[2].replace(/\n---[\s\S]*$/, ""))
      );

      if (/L1\s+sampai\s+L3/i.test(targetSpec)) {
        feedbackByOrder.set(1, fbText);
        feedbackByOrder.set(2, fbText);
        feedbackByOrder.set(3, fbText);
      } else {
        const nums = Array.from(targetSpec.matchAll(/L([1-3])/gi)).map((m) =>
          parseInt(m[1], 10)
        );
        if (nums.length > 0) {
          for (const n of nums) feedbackByOrder.set(n, fbText);
        } else {
          feedbackByOrder.set(1, fbText);
          feedbackByOrder.set(2, fbText);
          feedbackByOrder.set(3, fbText);
        }
      }
    }

    const exercises: ExtractedPracticeExercise[] = [];

    for (const qm of qMatches) {
      const exCode = qm[1];
      const orderIndex = parseInt(qm[2], 10);
      const indicatorCode = normalizeIndicatorCode(qm[3]);
      const body = qm[4].trim();

      // Pisahkan stem soal dari daftar opsi `* A. ...`
      const firstOptIdx = body.search(/^\*\s+A\.\s+/m);
      const questionText = normalizeIndicatorCode(
        (firstOptIdx !== -1 ? body.slice(0, firstOptIdx) : body).trim()
      );
      const optsBlock = firstOptIdx !== -1 ? body.slice(firstOptIdx) : "";

      const options: Record<"A" | "B" | "C" | "D", string> = {
        A: "",
        B: "",
        C: "",
        D: "",
      };
      const optRegex = /^\*\s+([ABCD])\.\s+(.+)$/gm;
      for (const om of optsBlock.matchAll(optRegex)) {
        options[om[1] as "A" | "B" | "C" | "D"] = normalizeIndicatorCode(om[2].trim());
      }

      const keyInfo = keyMap.get(orderIndex);
      if (!keyInfo) {
        throw new Error(`Kunci latihan tidak ditemukan untuk ${exCode}`);
      }

      const feedback = feedbackByOrder.get(orderIndex);
      exercises.push({
        code: exCode,
        indicatorCode,
        orderIndex,
        questionText,
        options,
        correctOption: keyInfo.correctOption,
        explanation: keyInfo.explanation,
        ...(feedback ? { feedback } : {}),
      });
    }

    exercises.sort((a, b) => a.orderIndex - b.orderIndex);
    byPackage.set(pkgCode, exercises);
  }

  return byPackage;
}

function parseMaterialPackages(
  mainText: string,
  exercisesByPkg: Map<string, ExtractedPracticeExercise[]>
): {
  packages: ExtractedSupportPackage[];
  conceptSummaryByChapter: Map<string, string>;
} {
  const packages: ExtractedSupportPackage[] = [];
  const conceptSummaryByChapter = new Map<string, string>();

  // Pisahkan tiap Bab (`## Bab 1: ...` s.d. `## Bab 6: ...`)
  const babRegex = /^##\s+Bab\s+([1-6]):\s+(.+)$/gm;
  const babMatches = Array.from(mainText.matchAll(babRegex));

  for (let b = 0; b < babMatches.length; b++) {
    const babNum = parseInt(babMatches[b][1], 10);
    const chapterCode = `B${babNum}`;
    const startIdx = babMatches[b].index! + babMatches[b][0].length;
    const endIdx = b + 1 < babMatches.length ? babMatches[b + 1].index! : mainText.length;
    const babChunk = mainText.slice(startIdx, endIdx);

    // Ambil Dasar konsep bab
    const conceptMatch = babChunk.match(
      /\*\*Dasar konsep:\*\*\s*([\s\S]*?)(?=\n---|\n###\s+Paket)/
    );
    const chapterConceptSummary = conceptMatch
      ? normalizeIndicatorCode(conceptMatch[1].replace(/\\\n/g, "\n\n").trim())
      : `Dasar konsep Bab ${babNum}.`;
    conceptSummaryByChapter.set(chapterCode, chapterConceptSummary);

    // Pisahkan 3 Paket (`### Paket Remedial (B#-R)`, `Reinforcement (B#-N)`, `Advance (B#-A)`)
    const pkgRegex = /^###\s+Paket\s+(Remedial|Reinforcement|Advance)\s+\((B[1-6]-[RNA])\)\s*$/gm;
    const pkgMatches = Array.from(babChunk.matchAll(pkgRegex));

    for (let p = 0; p < pkgMatches.length; p++) {
      const typeLabel = pkgMatches[p][1].toUpperCase() as
        | "REMEDIAL"
        | "REINFORCEMENT"
        | "ADVANCE";
      const pkgCode = pkgMatches[p][2];
      const pStart = pkgMatches[p].index! + pkgMatches[p][0].length;
      const pEnd = p + 1 < pkgMatches.length ? pkgMatches[p + 1].index! : babChunk.length;
      const pkgChunk = babChunk.slice(pStart, pEnd).replace(/\n---\s*$/, "").trim();

      // Pisahkan kotak penekanan + Sumber di akhir paket (blockquote terakhir yang memuat `*Sumber:`)
      const takeawayRegex =
        /\n(>\s*\*\*([^:*]+):\*\*[\s\S]*?\*Sumber:\s*([^\n*]+)\*\s*)$/;
      const takeawayMatch = pkgChunk.match(takeawayRegex);

      let sectionsRaw = pkgChunk;
      let keyTakeawayTitle = `Catatan Penekanan ${pkgCode}`;
      let keyTakeawayMarkdown = "";
      let referenceNote = "";

      if (takeawayMatch) {
        sectionsRaw = pkgChunk.slice(0, takeawayMatch.index!).trim();
        keyTakeawayTitle = takeawayMatch[2].trim();
        referenceNote = `Sumber: ${takeawayMatch[3].trim()}`;
        const fullTakeaway = stripBlockquotePrefix(takeawayMatch[1]);
        keyTakeawayMarkdown = normalizeIndicatorCode(
          fullTakeaway
            .replace(/^\*\*[^:*]+:\*\*\s*/, "")
            .replace(/\\?\n\*Sumber:[\s\S]*$/, "")
            .trim()
        );
      }

      // Pisahkan 3 seksi indikator (`#### B#-11 <Judul>`)
      const secRegex = /^####\s+(B[1-6]-[I1][1-3])\s+(.+)$/gm;
      const secMatches = Array.from(sectionsRaw.matchAll(secRegex));
      const sections: SupportPackageSection[] = [];

      for (let s = 0; s < secMatches.length; s++) {
        const indicatorCode = normalizeIndicatorCode(secMatches[s][1]);
        const title = secMatches[s][2].trim();
        const sStart = secMatches[s].index! + secMatches[s][0].length;
        const sEnd = s + 1 < secMatches.length ? secMatches[s + 1].index! : sectionsRaw.length;
        let secBody = sectionsRaw.slice(sStart, sEnd).trim();

        // Ekstrak blok pseudocode (```text ... ```) jika ada
        let pseudocode: string | undefined;
        const codeMatch = secBody.match(/```(?:text)?\r?\n([\s\S]*?)```/);
        if (codeMatch) {
          pseudocode = codeMatch[1].trimEnd();
          secBody = (
            secBody.slice(0, codeMatch.index!) +
            secBody.slice(codeMatch.index! + codeMatch[0].length)
          ).trim();
        }

        // Ekstrak Contoh bertahap (`> **Contoh B#-R-C1.** ...`, termasuk tabel/display math di dalamnya)
        const exampleStartMatch = secBody.match(
          /^>\s*\*\*Contoh\s+(B[1-6]-[RNA]-C[1-3])\.\*\*/m
        );
        let explanationMarkdown = "";
        let exampleCode = `${pkgCode}-C${s + 1}`;
        let exampleMarkdown = "";

        if (exampleStartMatch) {
          exampleCode = exampleStartMatch[1];
          explanationMarkdown = normalizeIndicatorCode(
            secBody.slice(0, exampleStartMatch.index!).trim()
          );
          const rawExample = secBody
            .slice(exampleStartMatch.index!)
            .replace(/^>\s*\*\*Contoh\s+B[1-6]-[RNA]-C[1-3]\.\*\*\s*/, "");

          // Hilangkan prefix blockquote `> ` tiap baris agar tabel Markdown & KaTeX tampil penuh
          exampleMarkdown = normalizeIndicatorCode(stripBlockquotePrefix(rawExample));
        } else {
          explanationMarkdown = normalizeIndicatorCode(secBody);
        }

        sections.push({
          indicatorCode,
          title,
          explanationMarkdown,
          ...(pseudocode ? { pseudocode } : {}),
          exampleCode,
          exampleMarkdown,
        });
      }

      const practiceExercises = exercisesByPkg.get(pkgCode) ?? [];

      packages.push({
        code: pkgCode,
        chapterCode,
        packageType: typeLabel,
        content: {
          conceptSummary: chapterConceptSummary,
          sections,
          keyTakeawayTitle,
          keyTakeawayMarkdown,
          referenceNote,
        },
        practiceExercises,
      });
    }
  }

  return { packages, conceptSummaryByChapter };
}

function updateChapterConceptSummaries(conceptSummaryByChapter: Map<string, string>) {
  if (!fs.existsSync(CHAPTERS_FILE)) return;
  const raw = JSON.parse(fs.readFileSync(CHAPTERS_FILE, "utf-8")) as {
    chapters: Array<{ code: string; conceptSummary: string; [k: string]: unknown }>;
  };

  for (const ch of raw.chapters) {
    const summary = conceptSummaryByChapter.get(ch.code);
    if (summary) ch.conceptSummary = summary;
  }

  fs.writeFileSync(CHAPTERS_FILE, JSON.stringify(raw, null, 2), "utf-8");
  console.log(`[extract-materials] Menyelaraskan Dasar Konsep 6 bab -> ${CHAPTERS_FILE}`);
}

async function main() {
  const inputPath = path.resolve(getArgValue("--input") ?? DEFAULT_INPUT);
  const outputPath = path.resolve(getArgValue("--output") ?? DEFAULT_OUTPUT);

  if (!fs.existsSync(inputPath)) {
    console.error(`[extract-materials] File sumber materi tidak ditemukan di:\n  ${inputPath}`);
    process.exit(1);
  }

  const rawMarkdown = fs.readFileSync(inputPath, "utf-8").replace(/\r\n/g, "\n");

  const lampiranIdx = rawMarkdown.search(/^##\s+Lampiran A:/m);
  const rujukanIdx = rawMarkdown.search(/^##\s+Rujukan konsep materi/m);

  if (lampiranIdx === -1) {
    throw new Error('Bagian "## Lampiran A:" tidak ditemukan pada file Markdown.');
  }

  const mainText = rawMarkdown.slice(0, lampiranIdx);
  const lampiranText = rawMarkdown.slice(
    lampiranIdx,
    rujukanIdx !== -1 ? rujukanIdx : rawMarkdown.length
  );

  const exercisesByPkg = parseExercisesSection(lampiranText);
  const { packages, conceptSummaryByChapter } = parseMaterialPackages(
    mainText,
    exercisesByPkg
  );

  updateChapterConceptSummaries(conceptSummaryByChapter);

  const exerciseCount = packages.reduce((sum, p) => sum + p.practiceExercises.length, 0);

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(
    outputPath,
    JSON.stringify(
      {
        sourceFile: path.basename(inputPath),
        extractedAt: new Date().toISOString(),
        packageCount: packages.length,
        exerciseCount,
        packages,
      },
      null,
      2
    ),
    "utf-8"
  );

  console.log(
    `[extract-materials] Berhasil mengekstrak ${packages.length} paket bantuan & ${exerciseCount} latihan mandiri -> ${outputPath}`
  );
}

main().catch((err) => {
  console.error("[extract-materials] Gagal:", err);
  process.exit(1);
});
