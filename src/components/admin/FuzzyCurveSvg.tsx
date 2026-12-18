"use client";

import { evaluateMembership, type MembershipCurve } from "@/lib/engine";

interface FuzzyCurveSvgProps {
  outputParams: {
    REMEDIAL: MembershipCurve;
    REINFORCEMENT: MembershipCurve;
    ADVANCE: MembershipCurve;
  };
  aggregatedCurve?: Array<{ z: number; mu: number }>;
  centroidRaw: number | null;
  remedialUpperBound?: number;
  reinforcementUpperBound?: number;
}

const WIDTH = 680;
const HEIGHT = 250;
const PAD_L = 46;
const PAD_R = 24;
const PAD_T = 26;
const PAD_B = 38;
const PLOT_W = WIDTH - PAD_L - PAD_R;
const PLOT_H = HEIGHT - PAD_T - PAD_B;

function xPos(z: number): number {
  return PAD_L + (Math.max(0, Math.min(100, z)) / 100) * PLOT_W;
}

function yPos(mu: number): number {
  return PAD_T + (1 - Math.max(0, Math.min(1, mu))) * PLOT_H;
}

function buildCurvePolyline(curve: MembershipCurve): string {
  const pts: string[] = [];
  for (let z = 0; z <= 100; z += 1) {
    const mu = evaluateMembership(z, curve);
    pts.push(`${xPos(z).toFixed(1)},${yPos(mu).toFixed(1)}`);
  }
  return pts.join(" ");
}

export function FuzzyCurveSvg({
  outputParams,
  aggregatedCurve,
  centroidRaw,
  remedialUpperBound = 35,
  reinforcementUpperBound = 65,
}: FuzzyCurveSvgProps) {
  // Sample setiap 5 titik (201 titik) dari 1.001 titik agar SVG ringan namun tetap tajam
  let areaPath = "";
  if (aggregatedCurve && aggregatedCurve.length > 0) {
    const sampled = aggregatedCurve.filter(
      (_, idx) => idx % 5 === 0 || idx === aggregatedCurve.length - 1
    );
    const startX = xPos(sampled[0].z).toFixed(1);
    const baseY = yPos(0).toFixed(1);
    const linePts = sampled
      .map((p) => `L ${xPos(p.z).toFixed(1)} ${yPos(p.mu).toFixed(1)}`)
      .join(" ");
    const endX = xPos(sampled[sampled.length - 1].z).toFixed(1);
    areaPath = `M ${startX} ${baseY} ${linePts} L ${endX} ${baseY} Z`;
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-[#D8E6F2] bg-white p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-[#0D1B2A]">
          Kurva Keluaran, Area Agregasi (MAX) &amp; Centroid z* (1.001 titik)
        </span>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#4B6B7C]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#4B6B7C]" />
            Remedial
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#3D5A80]" />
            Reinforcement
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0D1B2A]" />
            Advance
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded bg-[#3D5A80]/30" />
            Agregasi MAX
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-auto w-full min-w-[520px]"
        role="img"
        aria-label="Grafik kurva fungsi keanggotaan output Fuzzy Mamdani dan titik centroid"
      >
        {/* Horizontal gridlines (mu = 0, 0.5, 1.0) */}
        {[0, 0.5, 1].map((mu) => (
          <g key={mu}>
            <line
              x1={PAD_L}
              y1={yPos(mu)}
              x2={WIDTH - PAD_R}
              y2={yPos(mu)}
              stroke="#D8E6F2"
              strokeWidth="1"
            />
            <text
              x={PAD_L - 8}
              y={yPos(mu) + 4}
              textAnchor="end"
              fontSize="10"
              fill="#4B6B7C"
              fontFamily="monospace"
            >
              {mu.toFixed(1)}
            </text>
          </g>
        ))}

        {/* Vertical axis ticks */}
        {[0, 15, 25, 35, 50, 65, 75, 85, 100].map((z) => (
          <g key={z}>
            <line
              x1={xPos(z)}
              y1={yPos(0)}
              x2={xPos(z)}
              y2={yPos(0) + 5}
              stroke="#98B4C7"
              strokeWidth="1"
            />
            <text
              x={xPos(z)}
              y={yPos(0) + 18}
              textAnchor="middle"
              fontSize="10"
              fill="#4B6B7C"
              fontFamily="monospace"
            >
              {z}
            </text>
          </g>
        ))}

        {/* Ambang pemetaan paket (35 dan 65) */}
        {[remedialUpperBound, reinforcementUpperBound].map((th) => (
          <g key={th}>
            <line
              x1={xPos(th)}
              y1={PAD_T}
              x2={xPos(th)}
              y2={yPos(0)}
              stroke="#98B4C7"
              strokeWidth="1.2"
              strokeDasharray="4 4"
            />
            <text
              x={xPos(th)}
              y={PAD_T - 8}
              textAnchor="middle"
              fontSize="10"
              fill="#4B6B7C"
              fontFamily="monospace"
            >
              Batas {th}
            </text>
          </g>
        ))}

        {/* Aggregated MAX filled region */}
        {areaPath && (
          <path
            d={areaPath}
            fill="#3D5A80"
            fillOpacity="0.24"
            stroke="#3D5A80"
            strokeWidth="1.5"
          />
        )}

        {/* Base Output Membership Curves */}
        <polyline
          fill="none"
          stroke="#4B6B7C"
          strokeWidth="1.5"
          strokeDasharray="5 3"
          points={buildCurvePolyline(outputParams.REMEDIAL)}
        />
        <polyline
          fill="none"
          stroke="#3D5A80"
          strokeWidth="1.5"
          strokeDasharray="5 3"
          points={buildCurvePolyline(outputParams.REINFORCEMENT)}
        />
        <polyline
          fill="none"
          stroke="#0D1B2A"
          strokeWidth="1.5"
          strokeDasharray="5 3"
          points={buildCurvePolyline(outputParams.ADVANCE)}
        />

        {/* Vertical Centroid z* Line */}
        {centroidRaw !== null && (
          <g>
            <line
              x1={xPos(centroidRaw)}
              y1={PAD_T - 4}
              x2={xPos(centroidRaw)}
              y2={yPos(0)}
              stroke="#0D1B2A"
              strokeWidth="2.5"
            />
            <circle
              cx={xPos(centroidRaw)}
              cy={yPos(0)}
              r="4.5"
              fill="#0D1B2A"
            />
            <rect
              x={Math.min(Math.max(xPos(centroidRaw) - 38, PAD_L), WIDTH - PAD_R - 76)}
              y={PAD_T + 4}
              width="76"
              height="20"
              rx="10"
              fill="#0D1B2A"
            />
            <text
              x={Math.min(Math.max(xPos(centroidRaw), PAD_L + 38), WIDTH - PAD_R - 38)}
              y={PAD_T + 17.5}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="bold"
              fill="#FFFFFF"
              fontFamily="monospace"
            >
              z*={centroidRaw.toFixed(2)}
            </text>
          </g>
        )}

        {/* X Axis line */}
        <line
          x1={PAD_L}
          y1={yPos(0)}
          x2={WIDTH - PAD_R}
          y2={yPos(0)}
          stroke="#1B263B"
          strokeWidth="1.2"
        />
      </svg>
    </div>
  );
}
