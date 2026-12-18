"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  Activity,
  BookOpen,
  Download,
  FileQuestion,
  LayoutDashboard,
  LogOut,
  Menu,
  Sliders,
  Users,
  X,
} from "lucide-react";

interface AdminShellProps {
  admin: {
    name: string;
    email: string;
  };
  children: ReactNode;
}

const ADMIN_NAV = [
  { href: "/admin", label: "Ringkasan & Kontrol", icon: LayoutDashboard, exact: true },
  { href: "/admin/students", label: "Monitoring Mahasiswa", icon: Users },
  { href: "/admin/materials", label: "Materi & 18 Paket", icon: BookOpen },
  { href: "/admin/questions", label: "Bank Soal (288+)", icon: FileQuestion },
  { href: "/admin/fuzzy-config", label: "Konfigurasi Fuzzy", icon: Sliders },
  { href: "/admin/fuzzy-simulator", label: "Simulator Fuzzy", icon: Activity },
  { href: "/admin/exports", label: "Export Data Bab IV", icon: Download },
];

export function AdminShell({ admin, children }: AdminShellProps) {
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

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="space-y-0.5 py-2">
      {ADMIN_NAV.map((item) => {
        const Icon = item.icon;
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex h-11 items-center gap-3 rounded-none border-l-[3px] px-4 text-sm font-medium transition-colors ${
              active
                ? "border-[#C8D9E6] bg-[#3D5A80] text-white"
                : "border-transparent text-[#C8D9E6] hover:bg-[#0D1B2A]/60 hover:text-white"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#EAF2F8]/60 text-[#1B263B]">
      {/* Desktop Fixed Sidebar (240px Deep Navy #1B263B per DESIGN.md 5.7) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col justify-between bg-[#1B263B] text-[#C8D9E6] lg:flex">
        <div>
          <div className="border-b border-[#3D5A80]/30 bg-[#0D1B2A] px-4 py-4">
            <Link href="/admin" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-none border border-[#98B4C7]/40 bg-[#1B263B] font-mono text-sm font-bold text-white">
                KA
              </span>
              <div className="leading-tight">
                <span className="block text-sm font-bold text-white">
                  Panel Admin
                </span>
                <span className="block text-[11px] text-[#98B4C7]">
                  Perangkat Riset PLP
                </span>
              </div>
            </Link>
          </div>
          {renderNavLinks()}
        </div>

        <div className="border-t border-[#3D5A80]/30 bg-[#0D1B2A]/60 p-4">
          <p className="truncate text-xs font-semibold text-white">
            {admin.name}
          </p>
          <p className="truncate text-[11px] text-[#98B4C7]">{admin.email}</p>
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

      {/* Mobile / Tablet Top Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#3D5A80]/30 bg-[#1B263B] px-4 text-white lg:hidden">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Buka menu admin"
            className="inline-flex h-9 w-9 items-center justify-center rounded-none bg-[#0D1B2A] text-[#C8D9E6]"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-bold">Panel Admin PLP</span>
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
            className="flex h-full w-64 flex-col justify-between bg-[#1B263B] text-[#C8D9E6]"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between border-b border-[#3D5A80]/30 bg-[#0D1B2A] px-4 py-3.5">
                <span className="text-sm font-bold text-white">Panel Admin</span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Tutup menu admin"
                  className="rounded-none p-1 text-[#C8D9E6]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderNavLinks(() => setDrawerOpen(false))}
            </div>
            <div className="border-t border-[#3D5A80]/30 p-4 text-xs">
              <p className="font-semibold text-white">{admin.name}</p>
              <p className="text-[#98B4C7]">{admin.email}</p>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="lg:pl-60">
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
