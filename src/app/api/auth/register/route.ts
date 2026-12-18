import { z } from "zod";
import prisma from "@/lib/prisma";
import {
  hashPassword,
  setSessionCookie,
  signSessionToken,
} from "@/lib/auth";
import { AppError, handleApiError, ok } from "@/lib/api-response";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Nama lengkap minimal 2 karakter.").max(120),
  nim: z
    .string()
    .trim()
    .min(4, "NIM minimal 4 karakter.")
    .max(30)
    .regex(/^[A-Za-z0-9._-]+$/, "NIM hanya boleh memuat huruf, angka, titik, strip, atau garis bawah."),
  email: z.email("Format alamat email tidak valid.").transform((v) => v.trim().toLowerCase()),
  password: z
    .string()
    .min(8, "Kata sandi minimal 8 karakter.")
    .max(100),
  consentAccepted: z.literal(true, {
    error: "Anda wajib menyetujui Persetujuan Partisipasi Penelitian (Informed Consent).",
  }),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      throw new AppError(400, "INVALID_JSON", "Body permintaan harus berupa JSON valid.");
    }

    const input = registerSchema.parse(body);

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email: input.email }, { nim: input.nim }],
      },
      select: { email: true, nim: true },
    });

    if (existing) {
      if (existing.email === input.email) {
        throw new AppError(409, "EMAIL_TAKEN", "Alamat email sudah terdaftar.");
      }
      throw new AppError(409, "NIM_TAKEN", "NIM sudah terdaftar.");
    }

    const passwordHash = await hashPassword(input.password);

    const user = await prisma.user.create({
      data: {
        name: input.name,
        nim: input.nim,
        email: input.email,
        passwordHash,
        role: "STUDENT",
        consentAcceptedAt: new Date(),
      },
      select: {
        id: true,
        name: true,
        nim: true,
        email: true,
        role: true,
        consentAcceptedAt: true,
      },
    });

    const token = await signSessionToken({
      userId: user.id,
      role: user.role,
      email: user.email,
      name: user.name,
      nim: user.nim,
    });

    await setSessionCookie(token);

    return ok(
      {
        user,
        redirectTo: "/dashboard",
      },
      201
    );
  } catch (err) {
    return handleApiError(err);
  }
}
