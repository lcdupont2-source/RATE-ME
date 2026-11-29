// COURBE DE DISTRIBUTION RELATIVE GLICKO-2 (Top X % — mieux que Y % des utilisateurs)
'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { MIN_DUELS_FOR_STABILIZATION, glickoToNormalizedScore } from '@/lib/glicko';

type Props = {
  myRating: number | null;
  myDuelsCount: number;
  hasPhoto: boolean;
  isVerified: boolean;
  isUnlocked: boolean;
};

const MIN_PROFILES = 3;

const W = 300;
const H = 148;
const PAD_X = 12;
const BASE = 118;
const PLOT_H = 92;
const PLOT_W = W - PAD_X * 2;
const xOf = (score: number) => PAD_X + (score / 100) * PLOT_W;

export default function AttractivenessCurve({
  myRating,
  myDuelsCount,
  hasPhoto,
  isVerified,
  isUnlocked,
}: Props) {
  const [scores, setScores] = useState<number[] | null>(null);
  const [hoverScore, setHoverScore] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const canShowCurve =
    isUnlocked &&
    hasPhoto &&
    isVerified &&
    myDuelsCount >= MIN_DUELS_FOR_STABILIZATION &&
    myRating !== null;

  const myScore = myRating !== null ? glickoToNormalizedScore(myRating) : 50;

  useEffect(() => {
    if (!canShowCurve) return;

    let cancelled = false;
    const load = async () => {
      const { data } = await supabase.rpc('get_glicko_distribution');
      if (cancelled) return;
      const rows = (data ?? []) as { rating: number | string }[];
      setScores(rows.map((row) => glickoToNormalizedScore(Number(row.rating))));
    };
    load();

    return () => {
      cancelled = true;
    };
  }, [canShowCurve, myRating, myDuelsCount]);

  const others = useMemo(() => {
    if (!scores) return [];
    const list = [...scores];
    const index = list.findIndex((s) => Math.abs(s - myScore) < 0.05);
    if (index !== -1) list.splice(index, 1);
    return list;
  }, [scores, myScore]);

  const pct = (x: number): number => {
    if (others.length === 0) return 0;
    return Math.round((100 * others.filter((s) => s < x).length) / others.length);
  };

  const curve = useMemo(() => {
    if (!scores || scores.length === 0) return null;

    const n = scores.length;
    const mean = scores.reduce((a, b) => a + b, 0) / n;
    const sd = Math.sqrt(scores.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
    const h = Math.max(6, 1.06 * (sd || 8) * Math.pow(n, -0.2));

    const density = (x: number) => {
      let d = 0;
      for (const s of scores) d += Math.exp(-0.5 * ((x - s) / h) ** 2);
      return d;
    };

    const points: { x: number; d: number }[] = [];
    let maxD = 0;
    for (let x = 0; x <= 100; x += 2) {
      const d = density(x);
      points.push({ x, d });
      if (d > maxD) maxD = d;
    }

    const yAt = (x: number) => BASE - (density(x) / (maxD || 1)) * PLOT_H;

    const line = points
      .map((p, i) => {
        const y = BASE - (p.d / (maxD || 1)) * PLOT_H;
        return `${i === 0 ? 'M' : 'L'}${xOf(p.x).toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    const area = `${line} L${xOf(100)},${BASE} L${xOf(0)},${BASE} Z`;

    return { line, area, yAt };
  }, [scores]);

  const updateHover = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * W;
    const score = Math.min(100, Math.max(0, ((x - PAD_X) / PLOT_W) * 100));
    setHoverScore(score);
  };

  const card = 'bg-slate-900 border border-slate-800 rounded-2xl p-5 mt-4';

  if (!canShowCurve) return null;

  if (scores === null) {
    return (
      <div className={card}>
        <p className="text-sm text-slate-400 text-center">Chargement de la courbe...</p>
      </div>
    );
  }

  if (scores.length < MIN_PROFILES || !curve) {
    return (
      <div className={card}>
        <p className="text-xs text-slate-400 text-center">
          La courbe apparaîtra dès que {MIN_PROFILES} profils vérifiés seront classés (
          {scores.length}/{MIN_PROFILES}).
        </p>
      </div>
    );
  }

  const myPct = pct(myScore);
  const myTop = Math.max(1, 100 - myPct);
  const roundedHover = hoverScore !== null ? Math.round(hoverScore) : null;
  const hoverPct = roundedHover !== null ? pct(roundedHover) : null;
  const active = hoverScore ?? myScore;
  const markerY = curve.yAt(myScore);

  return (
    <div className={card}>
      <p className="text-center text-xs uppercase tracking-wider text-slate-400 mb-1">
        Position sur la courbe
      </p>
      <p className="text-center text-sm text-slate-200 mb-3">
        <strong className="text-indigo-400">Top {myTop} %</strong> — mieux que{' '}
        <strong className="text-white">{myPct} %</strong> des utilisateurs
      </p>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full select-none cursor-crosshair"
        style={{ touchAction: 'pan-y' }}
        onPointerMove={(e) => updateHover(e.clientX)}
        onPointerDown={(e) => updateHover(e.clientX)}
        onPointerLeave={() => setHoverScore(null)}
      >
        <defs>
          <clipPath id="attr-clip">
            <rect x={0} y={0} width={xOf(active)} height={H} />
          </clipPath>
        </defs>

        <path d={curve.area} fill="#1e293b" />
        <path d={curve.area} fill="#6366f1" fillOpacity={0.55} clipPath="url(#attr-clip)" />
        <path d={curve.line} fill="none" stroke="#818cf8" strokeWidth={2} />
        <line x1={PAD_X} y1={BASE} x2={W - PAD_X} y2={BASE} stroke="#475569" strokeWidth={1} />

        <line
          x1={xOf(myScore)}
          y1={markerY}
          x2={xOf(myScore)}
          y2={BASE}
          stroke="#e0e7ff"
          strokeWidth={1.5}
          strokeDasharray="3 3"
        />
        <circle cx={xOf(myScore)} cy={markerY} r={4} fill="#e0e7ff" />
        <text
          x={xOf(myScore)}
          y={Math.max(12, markerY - 8)}
          textAnchor="middle"
          fontSize={11}
          fontWeight="bold"
          fill="#e0e7ff"
        >
          Toi
        </text>

        {hoverScore !== null && (
          <>
            <line
              x1={xOf(hoverScore)}
              y1={8}
              x2={xOf(hoverScore)}
              y2={BASE}
              stroke="#94a3b8"
              strokeWidth={1}
            />
            <circle cx={xOf(hoverScore)} cy={curve.yAt(hoverScore)} r={3.5} fill="#a5b4fc" />
          </>
        )}

        <text x={xOf(0)} y={BASE + 16} textAnchor="middle" fontSize={10} fill="#94a3b8">
          Début
        </text>
        <text x={xOf(50)} y={BASE + 16} textAnchor="middle" fontSize={10} fill="#94a3b8">
          Médiane
        </text>
        <text x={xOf(100)} y={BASE + 16} textAnchor="middle" fontSize={10} fill="#94a3b8">
          Top 1 %
        </text>
      </svg>

      <p className="text-center text-xs text-slate-300 mt-2 min-h-[1.25rem]">
        {hoverPct !== null
          ? `Top ${Math.max(1, 100 - hoverPct)} % — mieux que ${hoverPct} % des utilisateurs`
          : 'Glisse ton doigt sur la courbe pour explorer le classement'}
      </p>
    </div>
  );
}
