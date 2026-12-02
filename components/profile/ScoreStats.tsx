// DASHBOARD CLASSEMENT RELATIF (TOP X % / MIEUX QUE Y %) AVEC QUOTA 15 DUELS & STABILISATION
'use client';

import Link from 'next/link';
import { MIN_DUELS_FOR_STABILIZATION, rdToPrecisionPct } from '@/lib/glicko';
import { useLanguage, translations } from '@/lib/i18n';

type ScoreStatsProps = {
  hasPhoto: boolean;
  isVerified: boolean;
  rating: number | null;
  rd: number | null;
  duelsCount: number;
  winsCount: number | null;
  votesCastCount: number;
  quotaRequired: number;
  isUnlocked: boolean;
  percentile: number | null;
  segmentCount: number;
  onShareClick?: () => void;
};

export default function ScoreStats({
  hasPhoto,
  isVerified,
  rating,
  rd,
  duelsCount,
  winsCount,
  votesCastCount,
  quotaRequired,
  isUnlocked,
  percentile,
  segmentCount,
  onShareClick,
}: ScoreStatsProps) {
  const { locale } = useLanguage();
  const t = translations[locale].stats;

  const remainingQuota = Math.max(0, quotaRequired - votesCastCount);
  const quotaPct = Math.min(100, Math.round((votesCastCount / quotaRequired) * 100));

  if (!isUnlocked) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-white">{t.lockedTitle}</span>
          <span className="text-xs font-semibold text-indigo-400">
            {votesCastCount} / {quotaRequired} {t.duelsUnit}
          </span>
        </div>

        <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-500 transition-all"
            style={{ width: `${quotaPct}%` }}
          />
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          <strong className="text-white">{t.giveBeforeReceive}</strong>{' '}
          {t.lockedDesc(remainingQuota)}
        </p>

        <Link
          href="/vote"
          className="block w-full text-center py-3 bg-indigo-600 hover:bg-indigo-500 active:scale-[0.99] text-white text-sm font-semibold rounded-xl transition"
        >
          {t.voteCta(votesCastCount, quotaRequired)}
        </Link>
      </div>
    );
  }

  if (!hasPhoto || !isVerified) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 text-center space-y-2">
        <p className="text-sm font-medium text-slate-200">
          {!hasPhoto ? t.noPhotoPrompt : t.unverifiedPrompt}
        </p>
        <p className="text-xs text-slate-400">{t.quotaDoneDesc(votesCastCount)}</p>
      </div>
    );
  }

  const isStabilized = duelsCount >= MIN_DUELS_FOR_STABILIZATION && rating !== null && rd !== null;
  if (!isStabilized) {
    const stabPct = Math.min(100, Math.round((duelsCount / MIN_DUELS_FOR_STABILIZATION) * 100));
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-white">{t.stabilizingTitle}</span>
          <span className="text-xs font-semibold text-indigo-400">
            {t.duelsReceived(duelsCount, MIN_DUELS_FOR_STABILIZATION)}
          </span>
        </div>

        <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-500 transition-all"
            style={{ width: `${stabPct}%` }}
          />
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          {t.stabilizingDesc(MIN_DUELS_FOR_STABILIZATION)}
        </p>
      </div>
    );
  }

  const betterThanPct = percentile !== null ? percentile : null;
  const topPct = betterThanPct !== null ? Math.max(1, 100 - betterThanPct) : null;
  const stabilityPct = rdToPrecisionPct(rd);
  const winRate =
    winsCount !== null && duelsCount > 0 ? Math.round((winsCount / duelsCount) * 100) : null;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-5">
      <div className="text-center space-y-1.5">
        <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
          {t.relativeRankLabel}
        </p>

        {topPct !== null && betterThanPct !== null ? (
          <>
            <p className="text-4xl font-extrabold text-indigo-400">Top {topPct} %</p>
            <p className="text-sm font-medium text-emerald-300">{t.betterThan(betterThanPct)}</p>
          </>
        ) : (
          <p className="text-lg font-bold text-slate-200">{t.waitingComparisons}</p>
        )}
      </div>

      {betterThanPct !== null && (
        <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-indigo-600 to-emerald-400 transition-all"
            style={{ width: `${betterThanPct}%` }}
          />
        </div>
      )}

      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-center">
        <div className="bg-slate-950/70 rounded-xl p-2.5">
          <p className="text-[11px] text-slate-400">{t.duels}</p>
          <p className="text-lg font-bold text-white">{duelsCount}</p>
        </div>
        <div className="bg-slate-950/70 rounded-xl p-2.5">
          <p className="text-[11px] text-slate-400">{t.wins}</p>
          <p className="text-lg font-bold text-white">
            {winRate !== null ? `${winRate} %` : '-'}
          </p>
        </div>
        <div className="bg-slate-950/70 rounded-xl p-2.5">
          <p className="text-[11px] text-slate-400">{t.stability}</p>
          <p className="text-lg font-bold text-indigo-300">{stabilityPct} %</p>
        </div>
      </div>

      {segmentCount > 1 && (
        <p className="text-[11px] text-slate-400 text-center">{t.comparedTo(segmentCount)}</p>
      )}

      {onShareClick && betterThanPct !== null && (
        <button
          type="button"
          onClick={onShareClick}
          className="w-full py-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.99] text-white text-sm font-semibold rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-indigo-950/50 cursor-pointer"
        >
          <span>✨</span>
          <span>{t.shareCardBtn}</span>
        </button>
      )}
    </div>
  );
}
