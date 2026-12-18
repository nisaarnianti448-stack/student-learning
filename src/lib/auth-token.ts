import { SignJWT, jwtVerify, type JWTPayload } from "jose";

export const SESSION_COOKIE_NAME = "ka_plp_session";
export const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 7; // 7 hari

const JWT_ISSUER = "kompleksitas-algoritma-plp";
const JWT_AUDIENCE = "kompleksitas-algoritma-plp-users";

export type SessionRole = "STUDENT" | "ADMIN";

export interface SessionTokenPayload extends JWTPayload {
  sub: string;
  role: SessionRole;
  email: string;
  name: string;
  nim: string;
}

function getSecretKey(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET ??
    (process.env.NODE_ENV !== "production"
      ? "dev-only-fallback-secret-change-in-production-32bytes"
      : "");

  if (!secret || secret.length < 16) {
    throw new Error(
      "AUTH_SECRET belum dikonfigurasi atau terlalu pendek (minimal 16 karakter)."
    );
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: {
  userId: string;
  role: SessionRole;
  email: string;
  name: string;
  nim: string;
}): Promise<string> {
  return new SignJWT({
    role: payload.role,
    email: payload.email,
    name: payload.name,
    nim: payload.nim,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionTokenPayload | null> {
  try {
    const { payload } = await jwtVerify<SessionTokenPayload>(
      token,
      getSecretKey(),
      {
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      }
    );

    if (
      typeof payload.sub !== "string" ||
      (payload.role !== "STUDENT" && payload.role !== "ADMIN")
    ) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}
