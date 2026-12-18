import { z } from "zod";
import prisma from "@/lib/prisma";
import {
  setSessionCookie,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { AppError, handleApiError, ok } from "@/lib/api-response";

const loginSchema = z.object({
  email: z.email("Format alamat email tidak valid.").transform((v) => v.trim().toLowerCase()),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      throw new AppError(400, "INVALID_JSON", "Body permintaan harus berupa JSON valid.");
    }

    const input = loginSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email: input.email },
      select: {
        id: true,
        name: true,
        nim: true,
        email: true,
        role: true,
        passwordHash: true,
        consentAcceptedAt: true,
      },
    });

    if (!user) {
      throw new AppError(401, "INVALID_CREDENTIALS", "Email atau kata sandi salah.");
    }

    const valid = await verifyPassword(input.password, user.passwordHash);
    if (!valid) {
      throw new AppError(401, "INVALID_CREDENTIALS", "Email atau kata sandi salah.");
    }

    const token = await signSessionToken({
      userId: user.id,
      role: user.role,
      email: user.email,
      name: user.name,
      nim: user.nim,
    });

    await setSessionCookie(token);

    const redirectTo = user.role === "ADMIN" ? "/admin" : "/dashboard";

    return ok({
      user: {
        id: user.id,
        name: user.name,
        nim: user.nim,
        email: user.email,
        role: user.role,
        consentAcceptedAt: user.consentAcceptedAt,
      },
      redirectTo,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
