import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/auth-token";

const AUTH_PAGES = new Set(["/login", "/register"]);

function isAdminPath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/api/admin/");
}

function isStudentProtectedPath(pathname: string): boolean {
  return (
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/") ||
    pathname.startsWith("/assessments/") ||
    pathname.startsWith("/chapters/") ||
    pathname === "/results" ||
    pathname.startsWith("/results/") ||
    pathname.startsWith("/api/assessments/") ||
    pathname.startsWith("/api/chapters/") ||
    pathname.startsWith("/api/student/")
  );
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isApi = pathname.startsWith("/api/");

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  // Redirect pengguna yang sudah login jika membuka /login atau /register
  if (AUTH_PAGES.has(pathname) && session) {
    const target = session.role === "ADMIN" ? "/admin" : "/dashboard";
    return NextResponse.redirect(new URL(target, request.url));
  }

  // Proteksi rute /admin/* dan /api/admin/* (wajib role === 'ADMIN')
  if (isAdminPath(pathname)) {
    if (!session) {
      if (isApi) {
        return NextResponse.json(
          {
            data: null,
            error: {
              code: "UNAUTHORIZED",
              message: "Autentikasi diperlukan.",
            },
          },
          { status: 401 }
        );
      }
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (session.role !== "ADMIN") {
      if (isApi) {
        return NextResponse.json(
          {
            data: null,
            error: {
              code: "FORBIDDEN",
              message: "Akses ditolak. Diperlukan hak akses Admin.",
            },
          },
          { status: 403 }
        );
      }
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    return NextResponse.next();
  }

  // Proteksi rute mahasiswa
  if (isStudentProtectedPath(pathname)) {
    if (!session) {
      if (isApi) {
        return NextResponse.json(
          {
            data: null,
            error: {
              code: "UNAUTHORIZED",
              message: "Silakan masuk terlebih dahulu.",
            },
          },
          { status: 401 }
        );
      }
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/register",
    "/dashboard/:path*",
    "/assessments/:path*",
    "/chapters/:path*",
    "/results/:path*",
    "/admin/:path*",
    "/api/assessments/:path*",
    "/api/chapters/:path*",
    "/api/student/:path*",
    "/api/admin/:path*",
  ],
};
