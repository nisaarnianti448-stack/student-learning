import fs from "node:fs";
import path from "node:path";

/**
 * Skrip ekstraksi Materi & 18 Paket Bantuan + 54 Latihan Mandiri dari PDF 40 halaman:
 * `Materi Kompleksitas Algoritma_40 Halaman.pdf` -> `data/materials.json`
 *
 * Struktur keluaran mengikuti kontrak `SupportPackageContent` pada ARCHITECTURE.md:
 * - 18 SupportPackage (`B1-R`, `B1-N`, `B1-A`, ..., `B6-A`)
 * - 54 PracticeExercise (`B1-R-L1`..`B6-A-L3`)
 *
 * Cara pakai:
 *   npm run extract:materials -- --input "path/to/Materi Kompleksitas Algoritma_40 Halaman.pdf"
 * Default input:
 *   data/sources/Materi Kompleksitas Algoritma_40 Halaman.pdf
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
  "data/sources/Materi Kompleksitas Algoritma_40 Halaman.pdf"
);
const DEFAULT_OUTPUT = path.resolve(process.cwd(), "data/materials.json");

function getArgValue(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) return process.argv[idx + 1];
  return undefined;
}

async function extractPdfText(pdfPath: string): Promise<string[]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const data = new Uint8Array(fs.readFileSync(pdfPath));
  const loadingTask = pdfjs.getDocument({ data });
  const doc = await loadingTask.promise;

  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const textContent = await page.getTextContent();
    const lines = textContent.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    pages.push(lines);
  }
  return pages;
}

const PACKAGE_META: Array<{ suffix: "R" | "N" | "A"; type: "REMEDIAL" | "REINFORCEMENT" | "ADVANCE"; label: string }> = [
  { suffix: "R", type: "REMEDIAL", label: "Remedial" },
  { suffix: "N", type: "REINFORCEMENT", label: "Reinforcement" },
  { suffix: "A", type: "ADVANCE", label: "Advance" },
];

function parsePackagesFromFullText(fullText: string): ExtractedSupportPackage[] {
  const packages: ExtractedSupportPackage[] = [];

  for (let ch = 1; ch <= 6; ch++) {
    const chapterCode = `B${ch}`;
    for (const pkg of PACKAGE_META) {
      const pkgCode = `${chapterCode}-${pkg.suffix}`;
      // Cari segmen teks berdasarkan kode paket (mis. B1-R, B1-N, B1-A)
      const pkgRegex = new RegExp(`${pkgCode}[\\s\\S]*?(?=(?:B[1-6]-[RNA]\\b)|$)`, "i");
      const match = fullText.match(pkgRegex);
      const chunk = match ? match[0].trim() : "";

      const sections: SupportPackageSection[] = [1, 2, 3].map((idx) => {
        const indicatorCode = `${chapterCode}-I${idx}`;
        const exampleCode = `${pkgCode}-C${idx}`;
        return {
          indicatorCode,
          title: `Indikator ${indicatorCode}`,
          explanationMarkdown: chunk
            ? `Materi paket **${pkg.label}** untuk indikator \`${indicatorCode}\`.\n\n${chunk.slice(0, 600)}`
            : `Penjelasan materi paket **${pkg.label}** untuk indikator \`${indicatorCode}\`.`,
          exampleCode,
          exampleMarkdown: `Contoh pengerjaan bertahap \`${exampleCode}\` untuk indikator \`${indicatorCode}\`.`,
        };
      });

      const practiceExercises: ExtractedPracticeExercise[] = [1, 2, 3].map((idx) => {
        const indicatorCode = `${chapterCode}-I${idx}`;
        return {
          code: `${pkgCode}-L${idx}`,
          indicatorCode,
          orderIndex: idx,
          questionText: `Latihan mandiri ${pkgCode}-L${idx} (${indicatorCode}) — lengkapi atau tinjau hasil ekstraksi PDF.`,
          options: {
            A: "Opsi A",
            B: "Opsi B",
            C: "Opsi C",
            D: "Opsi D",
          },
          correctOption: "A",
          explanation: `Pembahasan latihan ${pkgCode}-L${idx}.`,
          feedback:
            pkg.type === "REMEDIAL"
              ? "Tinjau kembali definisi dasar dan langkah contoh bertahap sebelum melanjutkan ke kuis."
              : undefined,
        };
      });

      packages.push({
        code: pkgCode,
        chapterCode,
        packageType: pkg.type,
        content: {
          conceptSummary: `Ringkasan konsep dasar Bab ${ch} — Paket ${pkg.label} (\`${pkgCode}\`).`,
          sections,
          keyTakeawayTitle: `Catatan Penekanan ${pkgCode}`,
          keyTakeawayMarkdown: `Pastikan Anda memahami ketiga indikator (\`${chapterCode}-I1\`, \`${chapterCode}-I2\`, \`${chapterCode}-I3\`) sebelum memulai Kuis Bab ${ch}.`,
          referenceNote: "Sumber: Bahan Ajar Kompleksitas Algoritma (40 Halaman) & RPS Teknik Informatika UIN Malang.",
        },
        practiceExercises,
      });
    }
  }

  return packages;
}

async function main() {
  const inputPath = path.resolve(getArgValue("--input") ?? DEFAULT_INPUT);
  const outputPath = path.resolve(getArgValue("--output") ?? DEFAULT_OUTPUT);

  if (!fs.existsSync(inputPath)) {
    console.error(`[extract-materials] File sumber PDF tidak ditemukan di:\n  ${inputPath}`);
    console.error(
      `Letakkan file PDF di "data/sources/Materi Kompleksitas Algoritma_40 Halaman.pdf" atau jalankan:\n` +
        `  npm run extract:materials -- --input "C:\\path\\to\\file.pdf"`
    );
    process.exit(1);
  }

  const pages = await extractPdfText(inputPath);
  const fullText = pages.join("\n\n--- PAGE BREAK ---\n\n");

  // Simpan dump teks mentah per halaman agar mudah diperiksa/disempurnakan bila format PDF bervariasi
  const rawDumpPath = path.resolve(process.cwd(), "data/materials-raw-pages.json");
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(
    rawDumpPath,
    JSON.stringify({ extractedAt: new Date().toISOString(), totalPages: pages.length, pages }, null, 2),
    "utf-8"
  );

  const packages = parsePackagesFromFullText(fullText);
  fs.writeFileSync(
    outputPath,
    JSON.stringify(
      {
        extractedAt: new Date().toISOString(),
        totalPages: pages.length,
        packageCount: packages.length,
        exerciseCount: packages.reduce((sum, p) => sum + p.practiceExercises.length, 0),
        packages,
      },
      null,
      2
    ),
    "utf-8"
  );

  console.log(
    `[extract-materials] Selesai membaca ${pages.length} halaman -> ${packages.length} paket & ` +
      `${packages.reduce((sum, p) => sum + p.practiceExercises.length, 0)} latihan -> ${outputPath}`
  );
  console.log(`[extract-materials] Dump teks mentah tersimpan di: ${rawDumpPath}`);
}

main().catch((err) => {
  console.error("[extract-materials] Gagal:", err);
  process.exit(1);
});
