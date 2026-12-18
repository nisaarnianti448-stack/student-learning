import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import prisma from "@/lib/prisma";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SEC,
  signSessionToken,
  verifySessionToken,
  type SessionRole,
  type SessionTokenPayload,
} from "@/lib/auth-token";
import { AppError } from "@/lib/api-response";

export {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SEC,
  signSessionToken,
  verifySessionToken,
  type SessionRole,
  type SessionTokenPayload,
};

const BCRYPT_ROUNDS = 10;

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, BCRYPT_ROUNDS);
}

export async function verifyPassword(
  plainPassword: string,
  passwordHash: string
): Promise<boolean> {
  return bcrypt.compare(plainPassword, passwordHash);
}

export interface AuthUser {
  id: string;
  name: string;
  nim: string;
  email: string;
  role: SessionRole;
  consentAcceptedAt: Date | null;
}

export function buildSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SEC,
  };
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, buildSessionCookieOptions());
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    ...buildSessionCookieOptions(),
    maxAge: 0,
  });
}

export async function getSessionPayload(): Promise<SessionTokenPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

/**
 * Mengambil user aktif dari database berdasarkan JWT HttpOnly cookie.
 * Mengembalikan null bila tidak ada sesi atau user tidak ditemukan.
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  const payload = await getSessionPayload();
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      name: true,
      nim: true,
      email: true,
      role: true,
      consentAcceptedAt: true,
    },
  });

  if (!user) return null;
  return user;
}

export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AppError(401, "UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }
  return user;
}

export async function requireStudent(): Promise<AuthUser> {
  const user = await requireUser();
  if (user.role !== "STUDENT") {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Akses ini hanya diperuntukkan bagi akun mahasiswa."
    );
  }
  return user;
}

export async function requireAdmin(): Promise<AuthUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Akses ditolak. Diperlukan hak akses Admin."
    );
  }
  return user;
}
