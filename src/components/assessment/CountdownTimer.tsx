"use client";

import { useEffect, useRef, useState } from "react";
import { Clock } from "lucide-react";

interface CountdownTimerProps {
  expiresAt: string;
  serverTime: string;
  onExpire: () => void;
  paused?: boolean;
}

function formatDuration(totalSec: number): string {
  const clamped = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  const pad = (n: number) => String(n).padStart(2, "0");

  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export function CountdownTimer({
  expiresAt,
  serverTime,
  onExpire,
  paused = false,
}: CountdownTimerProps) {
  const expireFiredRef = useRef(false);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  const [remainingSec, setRemainingSec] = useState<number>(() => {
    const serverNow = Date.parse(serverTime);
    const exp = Date.parse(expiresAt);
    return Math.max(0, Math.ceil((exp - serverNow) / 1000));
  });

  useEffect(() => {
    expireFiredRef.current = false;
    const serverOffsetMs = Date.parse(serverTime) - Date.now();
    const expMs = Date.parse(expiresAt);

    const computeRemaining = () => {
      const approxServerNow = Date.now() + serverOffsetMs;
      return Math.max(0, Math.ceil((expMs - approxServerNow) / 1000));
    };

    const tick = () => {
      const next = computeRemaining();
      setRemainingSec(next);
      if (next <= 0 && !expireFiredRef.current && !paused) {
        expireFiredRef.current = true;
        onExpireRef.current();
      }
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [expiresAt, serverTime, paused]);

  let styleClass = "border-[#D8E6F2] bg-[#EAF2F8] text-[#1B263B]";
  if (remainingSec <= 60) {
    styleClass = "border-[#E8BBB5] bg-[#FBEAE8] text-[#8E2E26]";
  } else if (remainingSec <= 300) {
    styleClass = "border-[#EBD2A3] bg-[#FBF3E4] text-[#8A5A14]";
  }

  return (
    <div
      aria-live="polite"
      className={`inline-flex h-10 items-center gap-2 rounded-full border px-4 font-mono text-sm font-bold tabular-nums transition-colors ${styleClass}`}
    >
      <Clock className="h-4 w-4 shrink-0" />
      <span>{formatDuration(remainingSec)}</span>
    </div>
  );
}
