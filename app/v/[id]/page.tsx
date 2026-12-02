// PAGE PUBLIQUE D'AUTHENTIFICATION DE SCORE VIA QR CODE (/v/[id])
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { glickoToNormalizedScore, rdToPrecisionPct } from '@/lib/glicko';
import { useLanguage, translations } from '@/lib/i18n';

type VerifiedScoreRow = {
  photo_id: string;
  is_public: boolean;
  pseudo: string | null;
  age: number | null;
  image_url: string | null;
  rating: number;
  rd: number;
  duels_count: number;
  wins_count: number;
  percentile: number | null;
  segment_count: number;
  verified_at: string;
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function VerifyScorePage() {
  const params = useParams<{ id: string }>();
  const { locale } = useLanguage();
  const t = translations[locale].verify;
  const tv = translations[locale].vote;

  const photoId = params?.id ?? '';
  const isValidUuid = UUID_REGEX.test(photoId);

  const [loading, setLoading] = useState(isValidUuid);
  const [record, setRecord] = useState<VerifiedScoreRow | null>(null);

  useEffect(() => {
    if (!isValidUuid) return;

    let cancelled = false;
    const load = async () => {
      const { data } = await supabase.rpc('verify_photo_score', {
        p_photo_id: photoId,
      });
      if (cancelled) return;
      const row = (Array.isArray(data) ? data[0] : data) as VerifiedScoreRow | undefined;
      setRecord(row ?? null);
      setLoading(false);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [photoId, isValidUuid]);

  if (loading) {
    return (
      <main className="flex-1 flex items-center justify-center text-slate-400 text-sm">
        {t.loading}
      </main>
    );
  }

  if (!record) {
    return (
      <main className="max-w-md mx-auto py-16 px-5 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-2xl">
          🔎
        </div>
        <h1 className="text-xl font-bold text-white">{t.notFoundTitle}</h1>
        <p className="text-sm text-slate-400 leading-relaxed">{t.notFoundDesc}</p>
        <Link
          href="/"
          className="inline-block px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl transition"
        >
          {t.ctaBtn}
        </Link>
      </main>
    );
  }

  const betterThanPct = record.percentile !== null ? Math.round(record.percentile) : null;
  const topPct = betterThanPct !== null ? Math.max(1, 100 - betterThanPct) : null;
  const normalizedScore = glickoToNormalizedScore(Number(record.rating));
  const winRate =
    record.duels_count > 0 ? Math.round((record.wins_count / record.duels_count) * 100) : 0;
  const stabilityPct = rdToPrecisionPct(Number(record.rd));

  return (
    <main className="max-w-md mx-auto py-8 sm:py-12 px-4 w-full">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 w-56 h-56 rounded-full bg-emerald-500/10 blur-3xl"
        />

        {/* Badge d'authentification live */}
        <div className="flex items-center justify-center">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 bg-emerald-950/70 border border-emerald-700/60 px-3 py-1.5 rounded-full">
            ✓ {t.authenticBadge}
          </span>
        </div>

        {/* Identité (uniquement si profil public) */}
        <div className="text-center space-y-2">
          {record.is_public && record.image_url ? (
            <img
              src={record.image_url}
              alt={record.pseudo ?? 'Portrait'}
              className="w-24 h-24 rounded-full object-cover object-[center_20%] mx-auto ring-2 ring-indigo-500/60 shadow-lg"
            />
          ) : (
            <div className="w-20 h-20 rounded-full bg-slate-950 border border-slate-800 flex items-center justify-center mx-auto text-2xl">
              🛡️
            </div>
          )}

          <p className="text-base font-semibold text-white">
            {record.is_public && record.pseudo
              ? `${record.pseudo}${record.age ? `, ${record.age} ${tv.yearsOld}` : ''}`
              : t.anonymousProtected}
          </p>
        </div>

        {/* Rang vérifié */}
        <div className="text-center space-y-1">
          <p className="text-[11px] uppercase tracking-wider text-slate-400">{t.liveRankLabel}</p>
          {topPct !== null && betterThanPct !== null ? (
            <>
              <p className="text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-white to-emerald-300">
                Top {topPct} %
              </p>
              <p className="text-sm font-medium text-emerald-300">{t.betterThan(betterThanPct)}</p>
            </>
          ) : (
            <p className="text-3xl font-extrabold text-indigo-300">
              {normalizedScore.toFixed(1)} / 100
            </p>
          )}
        </div>

        {/* Statistiques vérifiées */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-2.5">
            <p className="text-[11px] text-slate-400">{t.duels}</p>
            <p className="text-lg font-bold text-white">{record.duels_count}</p>
          </div>
          <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-2.5">
            <p className="text-[11px] text-slate-400">{t.avgScore}</p>
            <p className="text-lg font-bold text-indigo-300">{normalizedScore.toFixed(1)}</p>
          </div>
          <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-2.5">
            <p className="text-[11px] text-slate-400">{t.winRate}</p>
            <p className="text-lg font-bold text-emerald-300">{winRate} %</p>
          </div>
        </div>

        <p className="text-[11px] text-center text-slate-500">
          {t.stability} {stabilityPct} % · #{record.photo_id.slice(0, 6).toUpperCase()}
        </p>

        {/* CTA viral */}
        <div className="pt-2 border-t border-slate-800 text-center space-y-2">
          <p className="text-xs text-slate-400">{t.ctaPrompt}</p>
          <Link
            href="/"
            className="block w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl transition"
          >
            {t.ctaBtn}
          </Link>
        </div>
      </div>
    </main>
  );
}
