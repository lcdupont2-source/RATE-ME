// COURBE DE DISTRIBUTION RELATIVE (Top X % — mieux que Y % des utilisateurs)
'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { MIN_DUELS_FOR_STABILIZATION, glickoToNormalizedScore } from '@/lib/glicko';
import { useLanguage, translations } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';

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
  const { locale } = useLanguage();
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const t = translations[locale].curve;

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

  const card = 'surface-card rounded-2xl p-5 mt-4';

  if (!canShowCurve) return null;

  if (scores === null) {
    return (
      <div className={card}>
        <p className="text-sm theme-muted text-center">{t.loading}</p>
      </div>
    );
  }

  if (scores.length < MIN_PROFILES || !curve) {
    return (
      <div className={card}>
        <p className="text-xs theme-muted text-center">
          {t.notEnough(scores.length, MIN_PROFILES)}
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
      <p className="text-center text-xs uppercase tracking-wider theme-muted mb-1">{t.title}</p>
      <p className="text-center text-sm theme-body mb-3">
        <strong className="theme-accent-text">Top {myTop} %</strong> — {t.summaryPrefix}{' '}
        <strong className="theme-heading">{myPct} %</strong> {t.summarySuffix}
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
          <linearGradient id="attr-fill" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={isLight ? '#000000' : '#100c88'} stopOpacity={isLight ? '0.18' : '0.9'} />
            <stop offset="100%" stopColor={isLight ? '#18181b' : '#4743bf'} stopOpacity={isLight ? '0.32' : '0.85'} />
          </linearGradient>
        </defs>

        <path d={curve.area} fill={isLight ? '#f4f4f5' : '#0c0b1d'} />
        <path d={curve.area} fill="url(#attr-fill)" clipPath="url(#attr-clip)" />
        <path d={curve.line} fill="none" stroke={isLight ? '#000000' : '#837ffb'} strokeWidth={2} />
        <line
          x1={PAD_X}
          y1={BASE}
          x2={W - PAD_X}
          y2={BASE}
          stroke={isLight ? 'rgba(0,0,0,0.18)' : 'rgba(131,127,251,0.35)'}
          strokeWidth={1}
        />

        <line
          x1={xOf(myScore)}
          y1={markerY}
          x2={xOf(myScore)}
          y2={BASE}
          stroke={isLight ? '#000000' : '#ffffff'}
          strokeWidth={1.5}
          strokeDasharray="3 3"
        />
        <circle cx={xOf(myScore)} cy={markerY} r={4} fill={isLight ? '#000000' : '#ffffff'} />
        <text
          x={xOf(myScore)}
          y={Math.max(12, markerY - 8)}
          textAnchor="middle"
          fontSize={11}
          fontWeight="bold"
          fill={isLight ? '#000000' : '#ffffff'}
        >
          {t.you}
        </text>

        {hoverScore !== null && (
          <>
            <line
              x1={xOf(hoverScore)}
              y1={8}
              x2={xOf(hoverScore)}
              y2={BASE}
              stroke={isLight ? '#71717a' : '#94a3b8'}
              strokeWidth={1}
            />
            <circle cx={xOf(hoverScore)} cy={curve.yAt(hoverScore)} r={3.5} fill={isLight ? '#000000' : '#b6b4ff'} />
          </>
        )}

        <text x={xOf(0)} y={BASE + 16} textAnchor="middle" fontSize={10} fill={isLight ? '#6e6e73' : '#94a3b8'}>
          {t.start}
        </text>
        <text x={xOf(50)} y={BASE + 16} textAnchor="middle" fontSize={10} fill={isLight ? '#6e6e73' : '#94a3b8'}>
          {t.median}
        </text>
        <text x={xOf(100)} y={BASE + 16} textAnchor="middle" fontSize={10} fill={isLight ? '#6e6e73' : '#94a3b8'}>
          {t.top1}
        </text>
      </svg>

      <p className="text-center text-xs theme-body mt-2 min-h-[1.25rem]">
        {hoverPct !== null
          ? t.hoverText(Math.max(1, 100 - hoverPct), hoverPct)
          : t.exploreHint}
      </p>
    </div>
  );
}
