"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  FileCheck2,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Sparkles,
  X,
} from "lucide-react";
import type {
  StudentNavState,
  StudentSidebarNavItem,
} from "@/lib/services/learning-path.service";

interface StudentShellProps {
  user: {
    name: string;
    nim: string;
  };
  navState: StudentNavState;
  children: ReactNode;
}

const ITEM_ICON: Record<StudentSidebarNavItem["key"], typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  pretest: ClipboardList,
  material: BookOpen,
  quiz: ClipboardCheck,
  formative: Sparkles,
  posttest: FileCheck2,
  results: Award,
};

export function StudentShell({ user, navState, children }: StudentShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  function isItemActive(item: StudentSidebarNavItem): boolean {
    if (!item.href) return false;
    if (item.key === "material") {
      return pathname.startsWith("/chapters/") && pathname.endsWith("/material");
    }
    if (item.key === "quiz") {
      return pathname.startsWith("/chapters/") && pathname.endsWith("/quiz");
    }
    if (item.key === "formative") {
      return pathname.startsWith("/chapters/") && pathname.endsWith("/formative");
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  }

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav aria-label="Menu jalur belajar mahasiswa" className="space-y-0.5 py-2">
      {navState.items.map((item) => {
        const Icon = ITEM_ICON[item.key];
        const active = isItemActive(item);
        const isLocked = item.status === "LOCKED" || item.href === null;
        const isCompleted = item.status === "COMPLETED";

        const statusIndicator = isCompleted ? (
          <CheckCircle2
            className={`h-3.5 w-3.5 shrink-0 ${
              active ? "text-white" : "text-[#8CE0BE]"
            }`}
          />
        ) : item.status === "LOCKED" ? (
          <Lock className="h-3.5 w-3.5 shrink-0 text-[#98B4C7]/60" />
        ) : null;

        const inner = (
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-3">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate text-sm font-medium">{item.label}</span>
              </div>
              {statusIndicator}
            </div>
            <p
              className={`mt-0.5 truncate pl-7 text-[11px] ${
                active
                  ? "text-[#EAF2F8]/90"
                  : isCompleted
                    ? "text-[#B8DACB]"
                    : item.status === "LOCKED"
                      ? "text-[#98B4C7]/65"
                      : "text-[#98B4C7]"
              }`}
            >
              {item.helperText}
            </p>
          </div>
        );

        if (isLocked || !item.href) {
          return (
            <div
              key={item.key}
              aria-disabled="true"
              title={item.helperText}
              className={`flex cursor-not-allowed items-center rounded-none border-l-[3px] border-transparent px-4 py-2.5 ${
                isCompleted
                  ? "text-[#C8D9E6]/90"
                  : "text-[#98B4C7]/65"
              }`}
            >
              {inner}
            </div>
          );
        }

        return (
          <Link
            key={item.key}
            href={item.href}
            onClick={onNavigate}
            title={item.helperText}
            className={`flex items-center rounded-none border-l-[3px] px-4 py-2.5 transition-colors ${
              active
                ? "border-[#C8D9E6] bg-[#3D5A80] text-white"
                : "border-transparent text-[#C8D9E6] hover:bg-[#0D1B2A]/60 hover:text-white"
            }`}
          >
            {inner}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#EAF2F8]/60 text-[#1B263B]">
      {/* Desktop Fixed Sidebar (240px Deep Navy #1B263B — identik dengan AdminShell) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col justify-between overflow-y-auto bg-[#1B263B] text-[#C8D9E6] lg:flex">
        <div>
          <div className="border-b border-[#3D5A80]/30 bg-[#0D1B2A] px-4 py-4">
            <Link href="/dashboard" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-none border border-[#98B4C7]/40 bg-[#1B263B] font-mono text-sm font-bold text-white">
                KA
              </span>
              <div className="min-w-0 leading-tight">
                <span className="block truncate text-sm font-bold text-white">
                  Portal Belajar
                </span>
                <span className="block truncate text-[11px] text-[#98B4C7]">
                  Kompleksitas Algoritma
                </span>
              </div>
            </Link>
          </div>
          {renderNavLinks()}
        </div>

        <div className="border-t border-[#3D5A80]/30 bg-[#0D1B2A]/60 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-xs font-semibold text-white">
              {user.name}
            </p>
            <span className="shrink-0 font-mono text-[10px] text-[#98B4C7] tabular-nums">
              {navState.finishedChapters}/{navState.totalChapters}
            </span>
          </div>
          <p className="truncate font-mono text-[11px] text-[#98B4C7]">
            NIM {user.nim}
          </p>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-none border border-[#98B4C7]/40 bg-[#1B263B] text-xs font-semibold text-[#C8D9E6] transition-colors hover:bg-[#3D5A80] hover:text-white disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" />
            {loggingOut ? "Keluar..." : "Keluar"}
          </button>
        </div>
      </aside>

      {/* Mobile / Tablet Top Bar (identik dengan AdminShell) */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#3D5A80]/30 bg-[#1B263B] px-4 text-white lg:hidden">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Buka menu jalur belajar"
            className="inline-flex h-9 w-9 items-center justify-center rounded-none bg-[#0D1B2A] text-[#C8D9E6]"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-bold">Portal Belajar PLP</span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="inline-flex h-8 items-center gap-1.5 rounded-none border border-[#98B4C7]/40 px-3 text-xs text-[#C8D9E6]"
        >
          <LogOut className="h-3.5 w-3.5" />
          Keluar
        </button>
      </header>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-[#0D1B2A]/50 lg:hidden"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="flex h-full w-64 flex-col justify-between overflow-y-auto bg-[#1B263B] text-[#C8D9E6]"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between border-b border-[#3D5A80]/30 bg-[#0D1B2A] px-4 py-3.5">
                <span className="text-sm font-bold text-white">Portal Belajar</span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Tutup menu"
                  className="rounded-none p-1 text-[#C8D9E6]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderNavLinks(() => setDrawerOpen(false))}
            </div>
            <div className="border-t border-[#3D5A80]/30 p-4 text-xs">
              <p className="font-semibold text-white">{user.name}</p>
              <p className="font-mono text-[#98B4C7]">NIM {user.nim}</p>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area (identik dengan AdminShell) */}
      <div className="lg:pl-60">
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
