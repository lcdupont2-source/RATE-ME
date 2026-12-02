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
      <div className="surface-card rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold theme-heading">{t.lockedTitle}</span>
          <span className="text-xs font-semibold theme-accent-text">
            {votesCastCount} / {quotaRequired} {t.duelsUnit}
          </span>
        </div>

        <div className="w-full h-3 theme-track rounded-full overflow-hidden">
          <div
            className="h-full bar-accent transition-all"
            style={{ width: `${quotaPct}%` }}
          />
        </div>

        <p className="text-xs theme-body leading-relaxed">
          <strong className="theme-heading">{t.giveBeforeReceive}</strong>{' '}
          {t.lockedDesc(remainingQuota)}
        </p>

        <Link
          href="/vote"
          className="block w-full text-center py-3 btn-accent active:scale-[0.99] text-sm font-semibold rounded-xl transition"
        >
          {t.voteCta(votesCastCount, quotaRequired)}
        </Link>
      </div>
    );
  }

  if (!hasPhoto || !isVerified) {
    return (
      <div className="surface-card rounded-2xl p-5 text-center space-y-2">
        <p className="text-sm font-medium theme-body">
          {!hasPhoto ? t.noPhotoPrompt : t.unverifiedPrompt}
        </p>
        <p className="text-xs theme-muted">{t.quotaDoneDesc(votesCastCount)}</p>
      </div>
    );
  }

  const isStabilized = duelsCount >= MIN_DUELS_FOR_STABILIZATION && rating !== null && rd !== null;
  if (!isStabilized) {
    const stabPct = Math.min(100, Math.round((duelsCount / MIN_DUELS_FOR_STABILIZATION) * 100));
    return (
      <div className="surface-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold theme-heading">{t.stabilizingTitle}</span>
          <span className="text-xs font-semibold theme-accent-text">
            {t.duelsReceived(duelsCount, MIN_DUELS_FOR_STABILIZATION)}
          </span>
        </div>

        <div className="w-full h-2.5 theme-track rounded-full overflow-hidden">
          <div
            className="h-full bar-accent transition-all"
            style={{ width: `${stabPct}%` }}
          />
        </div>

        <p className="text-xs theme-muted leading-relaxed">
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
    <div className="surface-card rounded-2xl p-5 space-y-5 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-14 -right-14 w-44 h-44 rounded-full theme-hero-glow blur-3xl"
      />
      <div className="text-center space-y-1.5 relative">
        <p className="text-xs font-medium uppercase tracking-wider theme-muted">
          {t.relativeRankLabel}
        </p>

        {topPct !== null && betterThanPct !== null ? (
          <>
            <p className="text-4xl font-extrabold text-transparent bg-clip-text grad-accent-text">
              Top {topPct} %
            </p>
            <p className="text-sm font-medium theme-accent-soft">{t.betterThan(betterThanPct)}</p>
          </>
        ) : (
          <p className="text-lg font-bold theme-body">{t.waitingComparisons}</p>
        )}
      </div>

      {betterThanPct !== null && (
        <div className="w-full h-3 theme-track rounded-full overflow-hidden">
          <div
            className="h-full bar-accent transition-all"
            style={{ width: `${betterThanPct}%` }}
          />
        </div>
      )}

      <div className="grid grid-cols-3 gap-2 pt-2 border-t theme-divider text-center">
        <div className="theme-tile rounded-xl p-2.5">
          <p className="text-[11px] theme-muted">{t.duels}</p>
          <p className="text-lg font-bold theme-heading">{duelsCount}</p>
        </div>
        <div className="theme-tile rounded-xl p-2.5">
          <p className="text-[11px] theme-muted">{t.wins}</p>
          <p className="text-lg font-bold theme-heading">
            {winRate !== null ? `${winRate} %` : '-'}
          </p>
        </div>
        <div className="theme-tile rounded-xl p-2.5">
          <p className="text-[11px] theme-muted">{t.stability}</p>
          <p className="text-lg font-bold theme-accent-text">{stabilityPct} %</p>
        </div>
      </div>

      {segmentCount > 1 && (
        <p className="text-[11px] theme-muted text-center">{t.comparedTo(segmentCount)}</p>
      )}

      {onShareClick && betterThanPct !== null && (
        <button
          type="button"
          onClick={onShareClick}
          className="w-full py-3 btn-accent active:scale-[0.99] text-sm font-semibold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
        >
          <svg
            className="w-4 h-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
            <polyline points="16 6 12 2 8 6" />
            <line x1="12" x2="12" y1="2" y2="15" />
          </svg>
          <span>{t.shareCardBtn}</span>
        </button>
      )}
    </div>
  );
}
