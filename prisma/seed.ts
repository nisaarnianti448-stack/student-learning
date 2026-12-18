import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  PrismaClient,
  type AssessmentType,
  type Difficulty,
  type ExpertStatus,
  type PackageType,
  type Prisma,
  type QuestionCategory,
} from "../src/generated/prisma/client";

const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error(
    "DIRECT_URL atau DATABASE_URL belum dikonfigurasi di .env. Jalankan seed setelah mengisi .env."
  );
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

interface ChaptersFile {
  chapters: Array<{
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
  }>;
}

interface FuzzyDefaultFile {
  version: string;
  isActive: boolean;
  description: string;
  membershipParams: Prisma.InputJsonValue;
  rules: Prisma.InputJsonValue;
  thresholds: Prisma.InputJsonValue;
  emaWeights: Prisma.InputJsonValue;
}

interface MaterialsFile {
  packages: Array<{
    code: string;
    chapterCode: string;
    packageType: PackageType;
    content: Prisma.InputJsonValue;
    practiceExercises: Array<{
      code: string;
      indicatorCode: string;
      orderIndex: number;
      questionText: string;
      options: Prisma.InputJsonValue;
      correctOption: string;
      explanation: string;
      feedback?: string;
    }>;
  }>;
}

interface QuestionsFile {
  questions: Array<{
    code: string;
    assessmentType: AssessmentType;
    chapterCode: string;
    indicatorCode: string;
    category: QuestionCategory;
    difficulty: Difficulty;
    referenceTimeSec: number;
    fixedPosition: number;
    formativePacket: number | null;
    expertStatus: ExpertStatus;
    version: string;
    questionText: string;
    options: Prisma.InputJsonValue;
    correctOption: string;
    explanation: string;
  }>;
}

function readJsonIfExists<T>(relativePath: string): T | null {
  const fullPath = path.resolve(process.cwd(), relativePath);
  if (!fs.existsSync(fullPath)) return null;
  return JSON.parse(fs.readFileSync(fullPath, "utf-8")) as T;
}

async function seedAdminAndSettings() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@kompleksitas.ac.id";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "AdminPassword123!";
  const adminName = process.env.SEED_ADMIN_NAME ?? "Admin Peneliti";
  const adminNim = process.env.SEED_ADMIN_NIM ?? "ADMIN-001";

  const passwordHash = await bcrypt.hash(adminPassword, 10);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      role: "ADMIN",
    },
    create: {
      name: adminName,
      nim: adminNim,
      email: adminEmail,
      passwordHash,
      role: "ADMIN",
      consentAcceptedAt: new Date(),
    },
  });

  await prisma.systemSetting.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      learningPhaseClosed: false,
      posttestGlobalOpen: false,
      pretestTimerSec: 3600,
      quizTimerSec: 600,
      formativeTimerSec: 600,
      posttestTimerSec: 3600,
      updatedById: admin.id,
    },
  });

  return admin;
}

async function seedChaptersAndIndicators() {
  const data = readJsonIfExists<ChaptersFile>("data/chapters-indicators.json");
  if (!data) {
    throw new Error("File data/chapters-indicators.json tidak ditemukan.");
  }

  const chapterMap = new Map<string, string>();
  const indicatorMap = new Map<string, string>();

  for (const ch of data.chapters) {
    const chapter = await prisma.chapter.upsert({
      where: { code: ch.code },
      update: {
        number: ch.number,
        title: ch.title,
        conceptSummary: ch.conceptSummary,
      },
      create: {
        number: ch.number,
        code: ch.code,
        title: ch.title,
        conceptSummary: ch.conceptSummary,
      },
    });
    chapterMap.set(chapter.code, chapter.id);

    for (const ind of ch.indicators) {
      const indicator = await prisma.indicator.upsert({
        where: { code: ind.code },
        update: {
          chapterId: chapter.id,
          orderIndex: ind.orderIndex,
          subchapter: ind.subchapter,
          description: ind.description,
          rpsMeeting: ind.rpsMeeting,
        },
        create: {
          chapterId: chapter.id,
          code: ind.code,
          orderIndex: ind.orderIndex,
          subchapter: ind.subchapter,
          description: ind.description,
          rpsMeeting: ind.rpsMeeting,
        },
      });
      indicatorMap.set(indicator.code, indicator.id);
    }
  }

  return { chapterMap, indicatorMap };
}

async function seedFuzzyDefaultConfig() {
  const fuzzyData = readJsonIfExists<FuzzyDefaultFile>("data/fuzzy-default-v1.json");
  if (!fuzzyData) {
    throw new Error("File data/fuzzy-default-v1.json tidak ditemukan.");
  }

  // Immutable versioning: jika v1.0 sudah ada, jangan menimpa isinya
  const existing = await prisma.fuzzyConfigVersion.findUnique({
    where: { version: fuzzyData.version },
  });

  if (!existing) {
    const hasAnyActive = await prisma.fuzzyConfigVersion.findFirst({
      where: { isActive: true },
    });

    await prisma.fuzzyConfigVersion.create({
      data: {
        version: fuzzyData.version,
        isActive: !hasAnyActive,
        membershipParamsJson: fuzzyData.membershipParams,
        rulesJson: fuzzyData.rules,
        thresholdsJson: fuzzyData.thresholds,
        emaWeightsJson: fuzzyData.emaWeights,
        description: fuzzyData.description,
      },
    });
  }
}

async function seedMaterials(
  chapterMap: Map<string, string>,
  indicatorMap: Map<string, string>
) {
  const materialsData = readJsonIfExists<MaterialsFile>("data/materials.json");
  if (!materialsData) {
    console.warn(
      "[seed] data/materials.json belum ditemukan — melewati seed SupportPackage & PracticeExercise. " +
        "Jalankan `npm run extract:materials` terlebih dahulu setelah PDF materi tersedia."
    );
    return;
  }

  for (const pkg of materialsData.packages) {
    const chapterId = chapterMap.get(pkg.chapterCode);
    if (!chapterId) {
      throw new Error(`Chapter code tidak dikenal pada materials.json: ${pkg.chapterCode}`);
    }

    const savedPkg = await prisma.supportPackage.upsert({
      where: { code: pkg.code },
      update: {
        chapterId,
        packageType: pkg.packageType,
        contentJson: pkg.content,
      },
      create: {
        code: pkg.code,
        chapterId,
        packageType: pkg.packageType,
        contentJson: pkg.content,
      },
    });

    for (const ex of pkg.practiceExercises) {
      const indicatorId = indicatorMap.get(ex.indicatorCode);
      if (!indicatorId) {
        throw new Error(`Indicator code tidak dikenal pada practiceExercise ${ex.code}: ${ex.indicatorCode}`);
      }

      await prisma.practiceExercise.upsert({
        where: { code: ex.code },
        update: {
          packageId: savedPkg.id,
          indicatorId,
          orderIndex: ex.orderIndex,
          questionText: ex.questionText,
          optionsJson: ex.options,
          correctOption: ex.correctOption,
          explanation: ex.explanation,
          feedback: ex.feedback ?? null,
        },
        create: {
          code: ex.code,
          packageId: savedPkg.id,
          indicatorId,
          orderIndex: ex.orderIndex,
          questionText: ex.questionText,
          optionsJson: ex.options,
          correctOption: ex.correctOption,
          explanation: ex.explanation,
          feedback: ex.feedback ?? null,
        },
      });
    }
  }
}

async function seedQuestions(
  chapterMap: Map<string, string>,
  indicatorMap: Map<string, string>
) {
  const questionsData = readJsonIfExists<QuestionsFile>("data/questions.json");
  if (!questionsData) {
    console.warn(
      "[seed] data/questions.json belum ditemukan — melewati seed Question & QuestionVersion. " +
        "Jalankan `npm run extract:questions` terlebih dahulu setelah file Excel bank soal tersedia."
    );
    return;
  }

  const promoteDraftToLayak = process.env.SEED_PROMOTE_DRAF_TO_LAYAK === "true";

  for (const q of questionsData.questions) {
    const chapterId = chapterMap.get(q.chapterCode);
    const indicatorId = indicatorMap.get(q.indicatorCode);
    if (!chapterId || !indicatorId) {
      throw new Error(
        `Kode bab/indikator tidak ditemukan untuk soal ${q.code}: ${q.chapterCode} / ${q.indicatorCode}`
      );
    }

    const effectiveExpertStatus: ExpertStatus =
      promoteDraftToLayak && q.expertStatus === "DRAF" ? "LAYAK" : q.expertStatus;

    const question = await prisma.question.upsert({
      where: { code: q.code },
      update: {
        assessmentType: q.assessmentType,
        chapterId,
        indicatorId,
        category: q.category,
        difficulty: q.difficulty,
        referenceTimeSec: q.referenceTimeSec,
        fixedPosition: q.fixedPosition,
        formativePacket: q.formativePacket,
        expertStatus: effectiveExpertStatus,
        currentVersion: q.version,
      },
      create: {
        code: q.code,
        assessmentType: q.assessmentType,
        chapterId,
        indicatorId,
        category: q.category,
        difficulty: q.difficulty,
        referenceTimeSec: q.referenceTimeSec,
        fixedPosition: q.fixedPosition,
        formativePacket: q.formativePacket,
        expertStatus: effectiveExpertStatus,
        currentVersion: q.version,
      },
    });

    await prisma.questionVersion.upsert({
      where: {
        questionId_version: {
          questionId: question.id,
          version: q.version,
        },
      },
      update: {
        questionText: q.questionText,
        optionsJson: q.options,
        correctOption: q.correctOption,
        explanation: q.explanation,
      },
      create: {
        questionId: question.id,
        version: q.version,
        questionText: q.questionText,
        optionsJson: q.options,
        correctOption: q.correctOption,
        explanation: q.explanation,
        changeNote: "Initial seed import",
      },
    });
  }
}

async function main() {
  console.log("[seed] Memulai seeding database...");

  const admin = await seedAdminAndSettings();
  console.log(`[seed] Admin siap: ${admin.email} & SystemSetting (id=1)`);

  const { chapterMap, indicatorMap } = await seedChaptersAndIndicators();
  console.log(`[seed] Kurikulum siap: ${chapterMap.size} bab, ${indicatorMap.size} indikator`);

  await seedFuzzyDefaultConfig();
  console.log("[seed] FuzzyConfigVersion v1.0 siap (immutable)");

  await seedMaterials(chapterMap, indicatorMap);
  await seedQuestions(chapterMap, indicatorMap);

  const summary = {
    users: await prisma.user.count(),
    systemSettings: await prisma.systemSetting.count(),
    chapters: await prisma.chapter.count(),
    indicators: await prisma.indicator.count(),
    supportPackages: await prisma.supportPackage.count(),
    practiceExercises: await prisma.practiceExercise.count(),
    questions: await prisma.question.count(),
    questionVersions: await prisma.questionVersion.count(),
    fuzzyConfigVersions: await prisma.fuzzyConfigVersion.count(),
  };

  console.log("[seed] Ringkasan jumlah baris di database:", summary);
}

main()
  .catch((err) => {
    console.error("[seed] Terjadi kesalahan:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
