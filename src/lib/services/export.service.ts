import ExcelJS from "exceljs";
import prisma from "@/lib/prisma";
import {
  roundForDisplay,
  summarizePrePostCohort,
  type PrePostStudentRecord,
} from "@/lib/engine";

export type ResearchSheetKey = "prepost" | "mastery" | "fuzzy" | "responses";

interface TabularSheet {
  name: string;
  headers: string[];
  rows: Array<Array<string | number | boolean | null>>;
}

function formatNum(val: number | null | undefined, decimals = 2): number | string {
  if (val === null || val === undefined || !Number.isFinite(val)) return "";
  return roundForDisplay(val, decimals);
}

function escapeCsvCell(val: string | number | boolean | null | undefined): string {
  if (val === null || val === undefined) return "";
  const str = String(val);
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Mengumpulkan seluruh data 4 sheet penelitian Bab IV secara konsisten
 * dari PostgreSQL untuk diekspor baik sebagai XLSX (multi-sheet) maupun CSV.
 */
async function collectResearchSheets(): Promise<Record<ResearchSheetKey, TabularSheet>> {
  const [
    students,
    chapters,
    allPrePostSessions,
    allChapterProgresses,
    allMasteryHistories,
    allIndicatorMasteries,
    allFuzzyLogs,
    allResponses,
  ] = await Promise.all([
    prisma.user.findMany({
      where: { role: "STUDENT" },
      orderBy: [{ nim: "asc" }, { createdAt: "asc" }],
      select: { id: true, name: true, nim: true, email: true, fieldNotes: true },
    }),
    prisma.chapter.findMany({
      orderBy: { number: "asc" },
      include: {
        indicators: { orderBy: { orderIndex: "asc" }, select: { id: true, code: true } },
      },
    }),
    prisma.assessmentSession.findMany({
      where: {
        assessmentType: { in: ["PRETEST", "POSTTEST"] },
        status: "SUBMITTED",
      },
      orderBy: { submittedAt: "desc" },
      select: { userId: true, assessmentType: true, score: true },
    }),
    prisma.chapterProgress.findMany({
      select: {
        userId: true,
        chapterId: true,
        masteryValue: true,
        formativeRoundsCompleted: true,
        recommendedPackageType: true,
        status: true,
      },
    }),
    prisma.masteryHistory.findMany({
      where: { indicatorId: null },
      orderBy: { createdAt: "asc" },
      select: {
        userId: true,
        chapterId: true,
        stage: true,
        newValue: true,
      },
    }),
    prisma.indicatorMastery.findMany({
      select: { userId: true, indicatorId: true, masteryValue: true },
    }),
    prisma.fuzzyRecommendationLog.findMany({
      orderBy: [{ createdAt: "asc" }],
      include: {
        user: { select: { id: true, nim: true, name: true } },
        chapter: { select: { code: true, number: true, title: true } },
        configVersion: { select: { version: true } },
      },
    }),
    prisma.assessmentResponse.findMany({
      orderBy: [{ session: { startedAt: "asc" } }, { question: { code: "asc" } }],
      include: {
        session: {
          select: {
            id: true,
            userId: true,
            assessmentType: true,
            status: true,
            user: { select: { nim: true, name: true } },
          },
        },
        question: {
          select: {
            code: true,
            category: true,
            difficulty: true,
            referenceTimeSec: true,
            chapter: { select: { code: true } },
            indicator: { select: { code: true } },
          },
        },
        questionVersion: {
          select: { version: true },
        },
      },
    }),
  ]);

  // =========================================================================
  // SHEET 1: Ringkasan Pre-Post & N-Gain
  // =========================================================================
  const preMap = new Map<string, number>();
  const postMap = new Map<string, number>();
  for (const s of allPrePostSessions) {
    if (s.score === null) continue;
    if (s.assessmentType === "PRETEST" && !preMap.has(s.userId)) {
      preMap.set(s.userId, s.score);
    }
    if (s.assessmentType === "POSTTEST" && !postMap.has(s.userId)) {
      postMap.set(s.userId, s.score);
    }
  }

  const cohortInput: PrePostStudentRecord[] = students.map((st) => ({
    userId: st.id,
    pretestScore: preMap.has(st.id) ? preMap.get(st.id)! : null,
    posttestScore: postMap.has(st.id) ? postMap.get(st.id)! : null,
  }));

  const summary = summarizePrePostCohort(cohortInput);
  const studentById = new Map(students.map((s) => [s.id, s]));

  const prePostRows: Array<Array<string | number | boolean | null>> = summary.rows.map(
    (row) => {
      const st = studentById.get(row.userId)!;
      return [
        st.id,
        st.nim,
        st.name,
        formatNum(row.pretestScore, 2),
        formatNum(row.posttestScore, 2),
        formatNum(row.scoreDiff, 2),
        row.isCompletePair
          ? row.nGain.status === "UNDEFINED"
            ? "UNDEFINED"
            : formatNum(row.nGain.value, 4)
          : "",
        row.isCompletePair ? row.nGain.category : "TIDAK_LENGKAP",
        row.isCompletePair ? "LENGKAP" : "BELUM_LENGKAP",
        st.fieldNotes ?? "",
      ];
    }
  );

  // Tambahkan blok statistik deskriptif Bab IV di bawah tabel Sheet 1
  prePostRows.push([]);
  prePostRows.push(["RINGKASAN STATISTIK DESKRIPTIF (BAB IV)"]);
  prePostRows.push(["Metrik", "Nilai"]);
  prePostRows.push(["n Target (Mahasiswa Terdaftar)", summary.nTarget]);
  prePostRows.push(["n Aktif (Minimal Pretest/Posttest)", summary.nActive]);
  prePostRows.push(["n Pasangan Lengkap (Pre & Post)", summary.nCompletePairs]);
  prePostRows.push(["n Eligible N-Gain (Pretest < 100)", summary.nEligibleNGain]);
  prePostRows.push(["n N-Gain UNDEFINED (Pretest = 100)", summary.nUndefinedNGain]);
  prePostRows.push([]);
  prePostRows.push(["Variabel", "n", "Min", "Max", "Mean", "SD Sampel"]);
  prePostRows.push([
    "Skor Pretest",
    summary.pretestStats.n,
    formatNum(summary.pretestStats.min, 2),
    formatNum(summary.pretestStats.max, 2),
    formatNum(summary.pretestStats.mean, 2),
    formatNum(summary.pretestStats.sampleSD, 2),
  ]);
  prePostRows.push([
    "Skor Posttest",
    summary.posttestStats.n,
    formatNum(summary.posttestStats.min, 2),
    formatNum(summary.posttestStats.max, 2),
    formatNum(summary.posttestStats.mean, 2),
    formatNum(summary.posttestStats.sampleSD, 2),
  ]);
  prePostRows.push([
    "Selisih Skor (Post - Pre)",
    summary.scoreDiffStats.n,
    formatNum(summary.scoreDiffStats.min, 2),
    formatNum(summary.scoreDiffStats.max, 2),
    formatNum(summary.scoreDiffStats.mean, 2),
    formatNum(summary.scoreDiffStats.sampleSD, 2),
  ]);
  prePostRows.push([
    "N-Gain Individual (nilai negatif dipertahankan)",
    summary.nGainStats.n,
    formatNum(summary.nGainStats.min, 4),
    formatNum(summary.nGainStats.max, 4),
    formatNum(summary.nGainStats.mean, 4),
    formatNum(summary.nGainStats.sampleSD, 4),
  ]);

  const prepostSheet: TabularSheet = {
    name: "Pre-Post & N-Gain",
    headers: [
      "User ID",
      "NIM",
      "Nama",
      "Skor Pretest",
      "Skor Posttest",
      "Selisih Skor",
      "N-Gain Individual",
      "Kategori N-Gain",
      "Kelengkapan Pasangan",
      "Catatan Lapangan",
    ],
    rows: prePostRows,
  };

  // =========================================================================
  // SHEET 2: Perjalanan Mastery & Status Bab
  // =========================================================================
  const progressMap = new Map<string, (typeof allChapterProgresses)[number]>();
  for (const cp of allChapterProgresses) {
    progressMap.set(`${cp.userId}|${cp.chapterId}`, cp);
  }

  const stageMap = new Map<string, number>();
  for (const h of allMasteryHistories) {
    stageMap.set(`${h.userId}|${h.chapterId}|${h.stage}`, h.newValue);
  }

  const indMasteryMap = new Map<string, number>();
  for (const im of allIndicatorMasteries) {
    indMasteryMap.set(`${im.userId}|${im.indicatorId}`, im.masteryValue);
  }

  const masteryRows: Array<Array<string | number | boolean | null>> = [];
  for (const st of students) {
    for (const ch of chapters) {
      const cp = progressMap.get(`${st.id}|${ch.id}`);
      const mPre = stageMap.get(`${st.id}|${ch.id}|PRETEST`) ?? null;
      const mQuiz = stageMap.get(`${st.id}|${ch.id}|QUIZ`) ?? null;
      const mF1 = stageMap.get(`${st.id}|${ch.id}|FORMATIVE_1`) ?? null;
      const mF2 = stageMap.get(`${st.id}|${ch.id}|FORMATIVE_2`) ?? null;

      const i1 = ch.indicators[0]
        ? (indMasteryMap.get(`${st.id}|${ch.indicators[0].id}`) ?? null)
        : null;
      const i2 = ch.indicators[1]
        ? (indMasteryMap.get(`${st.id}|${ch.indicators[1].id}`) ?? null)
        : null;
      const i3 = ch.indicators[2]
        ? (indMasteryMap.get(`${st.id}|${ch.indicators[2].id}`) ?? null)
        : null;

      masteryRows.push([
        st.id,
        st.nim,
        st.name,
        ch.code,
        ch.title,
        formatNum(mPre, 2),
        formatNum(mQuiz, 2),
        formatNum(mF1, 2),
        formatNum(mF2, 2),
        formatNum(cp?.masteryValue ?? null, 2),
        formatNum(i1, 2),
        formatNum(i2, 2),
        formatNum(i3, 2),
        cp?.formativeRoundsCompleted ?? 0,
        cp?.recommendedPackageType ?? "",
        cp?.status ?? "BELUM_PRETEST",
      ]);
    }
  }

  const masterySheet: TabularSheet = {
    name: "Perjalanan Mastery",
    headers: [
      "User ID",
      "NIM",
      "Nama",
      "Kode Bab",
      "Nama Bab",
      "Mastery Awal (Pretest)",
      "Mastery Pasca-Kuis",
      "Mastery Pasca-Formatif 1",
      "Mastery Pasca-Formatif 2",
      "Mastery Akhir Bab",
      "Mastery Indikator 1",
      "Mastery Indikator 2",
      "Mastery Indikator 3",
      "Putaran Formatif",
      "Paket Rekomendasi",
      "Status Akhir Bab",
    ],
    rows: masteryRows,
  };

  // =========================================================================
  // SHEET 3: Riwayat Rekomendasi Fuzzy Mamdani
  // =========================================================================
  const fuzzyRows: Array<Array<string | number | boolean | null>> = allFuzzyLogs.map(
    (log) => [
      log.user.id,
      log.user.nim,
      log.user.name,
      log.chapter.code,
      log.chapter.title,
      log.createdAt.toISOString(),
      formatNum(log.masteryInput, 4),
      formatNum(log.tbActual, 4),
      formatNum(log.tbClamped, 4),
      formatNum(log.ceErrorPct, 4),
      formatNum(log.peErrorPct, 4),
      formatNum(log.atBurden, 4),
      formatNum(log.eabInput, 4),
      log.centroidOutput !== null ? log.centroidOutput : "",
      formatNum(log.centroidOutput, 2),
      log.recommendedPackage ?? "",
      log.status,
      log.configVersion.version,
    ]
  );

  const fuzzySheet: TabularSheet = {
    name: "Log Rekomendasi Fuzzy",
    headers: [
      "User ID",
      "NIM",
      "Nama",
      "Kode Bab",
      "Nama Bab",
      "Timestamp",
      "Mastery Input",
      "TB Aktual",
      "TB Clamped",
      "CE (%)",
      "PE (%)",
      "AT (%)",
      "EAB Input",
      "Centroid z* (Raw)",
      "Centroid z* (2 Desimal)",
      "Paket Rekomendasi",
      "Status Log",
      "Versi Config Fuzzy",
    ],
    rows: fuzzyRows,
  };

  // =========================================================================
  // SHEET 4: Log Respons Per Butir
  // =========================================================================
  const responseRows: Array<Array<string | number | boolean | null>> =
    allResponses.map((r) => [
      r.session.id,
      r.session.userId,
      r.session.user.nim,
      r.session.user.name,
      r.session.assessmentType,
      r.session.status,
      r.question.chapter.code,
      r.question.indicator.code,
      r.question.code,
      r.questionVersion.version,
      r.question.category,
      r.question.difficulty,
      r.selectedOption ?? "",
      r.isCorrect === null ? "" : r.isCorrect ? 1 : 0,
      r.durationSec,
      r.question.referenceTimeSec,
      r.openedAt ? r.openedAt.toISOString() : "",
    ]);

  const responsesSheet: TabularSheet = {
    name: "Log Respons Per Butir",
    headers: [
      "Session ID",
      "User ID",
      "NIM",
      "Nama",
      "Jenis Asesmen",
      "Status Sesi",
      "Kode Bab",
      "Kode Indikator",
      "ID Soal",
      "Versi Soal",
      "Kategori Soal",
      "Kesulitan",
      "Jawaban Dipilih",
      "Benar (1/0)",
      "Durasi Aktual (dtk)",
      "Waktu Acuan (dtk)",
      "Waktu Dibuka",
    ],
    rows: responseRows,
  };

  return {
    prepost: prepostSheet,
    mastery: masterySheet,
    fuzzy: fuzzySheet,
    responses: responsesSheet,
  };
}

/**
 * Menghasilkan file `.xlsx` 4-Sheet siap olah Bab IV melalui ExcelJS.
 */
export async function generateResearchWorkbookBuffer(): Promise<Buffer> {
  const sheets = await collectResearchSheets();
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Kompleksitas Algoritma PLP (Fuzzy Mamdani)";
  workbook.created = new Date();

  const order: ResearchSheetKey[] = ["prepost", "mastery", "fuzzy", "responses"];

  for (const key of order) {
    const spec = sheets[key];
    const ws = workbook.addWorksheet(spec.name);

    const headerRow = ws.addRow(spec.headers);
    headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
    headerRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0D1B2A" },
    };
    headerRow.alignment = { vertical: "middle", horizontal: "left" };

    for (const r of spec.rows) {
      ws.addRow(r);
    }

    // Auto-width rapi
    ws.columns.forEach((col, idx) => {
      const headerLen = spec.headers[idx]?.length ?? 12;
      col.width = Math.min(Math.max(headerLen + 4, 14), 38);
    });
    ws.views = [{ state: "frozen", ySplit: 1 }];
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

/**
 * Menghasilkan file `.csv` (UTF-8 dengan BOM agar langsung rapi di Excel Windows)
 * untuk salah satu dari 4 sheet riset.
 */
export async function generateResearchCsv(sheetKey: ResearchSheetKey): Promise<{
  filename: string;
  csv: string;
}> {
  const sheets = await collectResearchSheets();
  const spec = sheets[sheetKey];
  const lines = [
    spec.headers.map(escapeCsvCell).join(","),
    ...spec.rows.map((row) => row.map(escapeCsvCell).join(",")),
  ];
  const bom = "\uFEFF";
  return {
    filename: `riset-${sheetKey}.csv`,
    csv: bom + lines.join("\r\n"),
  };
}
