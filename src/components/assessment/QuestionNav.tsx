"use client";

import { useState } from "react";
import { Grid, X } from "lucide-react";

interface QuestionNavItem {
  questionId: string;
  displayOrder: number;
  answered: boolean;
}

interface QuestionNavProps {
  items: QuestionNavItem[];
  currentIndex: number;
  onSelect: (index: number) => void;
  answeredCount: number;
}

export function QuestionNav({
  items,
  currentIndex,
  onSelect,
  answeredCount,
}: QuestionNavProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const renderGrid = (onPick: (idx: number) => void) => (
    <div className="grid grid-cols-6 gap-2">
      {items.map((item, idx) => {
        const isActive = idx === currentIndex;
        let btnClass =
          "border-[#98B4C7] bg-white text-[#1B263B] hover:border-[#3D5A80] hover:bg-[#D8E6F2]/50";
        if (isActive) {
          btnClass = "border-[#3D5A80] bg-[#3D5A80] text-white";
        } else if (item.answered) {
          btnClass = "border-[#98B4C7] bg-[#C8D9E6] text-[#0D1B2A]";
        }

        return (
          <button
            key={item.questionId}
            type="button"
            onClick={() => onPick(idx)}
            aria-label={`Soal nomor ${item.displayOrder}${item.answered ? " (terjawab)" : ""}`}
            aria-current={isActive ? "step" : undefined}
            className={`flex h-10 items-center justify-center rounded-lg border font-mono text-xs font-semibold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D5A80] ${btnClass}`}
          >
            {item.displayOrder}
          </button>
        );
      })}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar Panel */}
      <aside className="hidden rounded-2xl border border-[#D8E6F2] bg-[#EAF2F8] p-5 lg:block">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#0D1B2A]">Navigasi Soal</h2>
          <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-xs font-semibold text-[#3D5A80] tabular-nums">
            {answeredCount}/{items.length}
          </span>
        </div>

        <div className="mt-4">{renderGrid(onSelect)}</div>

        <div className="mt-5 space-y-1.5 border-t border-[#C8D9E6] pt-4 text-xs text-[#4B6B7C]">
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded bg-[#3D5A80]" />
            <span>Sedang dibuka</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded border border-[#98B4C7] bg-[#C8D9E6]" />
            <span>Sudah dijawab</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded border border-[#98B4C7] bg-white" />
            <span>Belum dijawab</span>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Bottom Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#D8E6F2] bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="flex h-11 w-full items-center justify-between rounded-full border border-[#98B4C7] bg-[#EAF2F8] px-4 text-xs font-semibold text-[#0D1B2A]"
        >
          <span className="flex items-center gap-2">
            <Grid className="h-4 w-4 text-[#3D5A80]" />
            Navigasi Soal
          </span>
          <span className="font-mono tabular-nums text-[#3D5A80]">
            Soal {currentIndex + 1}/{items.length} · {answeredCount} terjawab
          </span>
        </button>
      </div>

      {/* Mobile Bottom Sheet Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-[#0D1B2A]/40 lg:hidden"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="max-h-[75vh] w-full overflow-y-auto rounded-t-2xl bg-[#EAF2F8] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#0D1B2A]">
                  Pilih Nomor Soal
                </h2>
                <p className="font-mono text-xs text-[#4B6B7C] tabular-nums">
                  {answeredCount} dari {items.length} soal terjawab
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Tutup navigasi soal"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#0D1B2A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {renderGrid((idx) => {
              onSelect(idx);
              setDrawerOpen(false);
            })}
          </div>
        </div>
      )}
    </>
  );
}
