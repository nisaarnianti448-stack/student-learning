import { NextResponse } from "next/server";
import { z } from "zod";

export class AppError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function fail(
  status: number,
  code: string,
  message: string,
  details?: unknown
) {
  return NextResponse.json(
    {
      data: null,
      error: {
        code,
        message,
        ...(details !== undefined ? { details } : {}),
      },
    },
    { status }
  );
}

export function handleApiError(err: unknown) {
  if (err instanceof AppError) {
    return fail(err.status, err.code, err.message, err.details);
  }

  if (err instanceof z.ZodError) {
    const flattened = z.flattenError(err);
    return fail(
      400,
      "VALIDATION_ERROR",
      "Data masukan tidak valid.",
      flattened
    );
  }

  // Tangani Prisma unique constraint error (P2002) tanpa bergantung pada runtime class internal
  if (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: string }).code === "P2002"
  ) {
    return fail(
      409,
      "CONFLICT",
      "Data unik sudah terdaftar. Periksa kembali NIM atau email Anda."
    );
  }

  console.error("[API_ERROR]", err);
  return fail(500, "INTERNAL_SERVER_ERROR", "Terjadi kesalahan pada server.");
}
