// DASHBOARD CLASSEMENT RELATIF (TOP X % / MIEUX QUE Y %) AVEC QUOTA 15 DUELS & STABILISATION
import Link from 'next/link';
import { MIN_DUELS_FOR_STABILIZATION, rdToPrecisionPct } from '@/lib/glicko';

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
}: ScoreStatsProps) {
  const remainingQuota = Math.max(0, quotaRequired - votesCastCount);
  const quotaPct = Math.min(100, Math.round((votesCastCount / quotaRequired) * 100));

  // 1. Quota non atteint (Donner avant de recevoir : 15 duels)
  if (!isUnlocked) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-white">🔒 Statistiques verrouillées</span>
          <span className="text-xs font-semibold text-indigo-400">
            {votesCastCount} / {quotaRequired} duels
          </span>
        </div>

        <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-500 transition-all"
            style={{ width: `${quotaPct}%` }}
          />
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          <strong className="text-white">Donner avant de recevoir :</strong> vote encore sur{' '}
          <strong className="text-white">
            {remainingQuota} duel{remainingQuota > 1 ? 's' : ''}
          </strong>{' '}
          pour débloquer ton classement relatif (Top %) et tes statistiques.
        </p>

        <Link
          href="/vote"
          className="block w-full text-center py-3 bg-indigo-600 hover:bg-indigo-500 active:scale-[0.99] text-white text-sm font-semibold rounded-xl transition"
        >
          Voter en duels ({votesCastCount}/{quotaRequired})
        </Link>
      </div>
    );
  }

  // 2. Pas encore de photo vérifiée
  if (!hasPhoto || !isVerified) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 text-center space-y-2">
        <p className="text-sm font-medium text-slate-200">
          {!hasPhoto
            ? 'Ajoute une photo vérifiée par selfie pour entrer dans le classement.'
            : 'Ta photo actuelle n\u2019est pas encore vérifiée par selfie.'}
        </p>
        <p className="text-xs text-slate-400">
          Quota débloqué ({votesCastCount} duels votés) : dès que ta photo vérifiée reçoit des
          duels, ton classement apparaîtra ici.
        </p>
      </div>
    );
  }

  // 3. Score en cours de stabilisation (< 5 duels reçus)
  const isStabilized = duelsCount >= MIN_DUELS_FOR_STABILIZATION && rating !== null && rd !== null;
  if (!isStabilized) {
    const stabPct = Math.min(100, Math.round((duelsCount / MIN_DUELS_FOR_STABILIZATION) * 100));
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-white">⏳ Score en cours de stabilisation</span>
          <span className="text-xs font-semibold text-indigo-400">
            {duelsCount} / {MIN_DUELS_FOR_STABILIZATION} duels reçus
          </span>
        </div>

        <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-500 transition-all"
            style={{ width: `${stabPct}%` }}
          />
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Ta photo démarre à égalité avec tout le monde. Dès qu&apos;elle aura participé à{' '}
          {MIN_DUELS_FOR_STABILIZATION} duels, ton classement relatif clair (ex. Top 18 %) sera
          affiché ici.
        </p>
      </div>
    );
  }

  // 4. Score stabilisé : affichage clair du classement relatif (Top X % — mieux que Y %)
  const betterThanPct = percentile !== null ? percentile : null;
  const topPct = betterThanPct !== null ? Math.max(1, 100 - betterThanPct) : null;
  const stabilityPct = rdToPrecisionPct(rd);
  const winRate = winsCount !== null && duelsCount > 0 ? Math.round((winsCount / duelsCount) * 100) : null;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-5">
      <div className="text-center space-y-1.5">
        <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
          Ton classement relatif
        </p>

        {topPct !== null && betterThanPct !== null ? (
          <>
            <p className="text-4xl font-extrabold text-indigo-400">Top {topPct} %</p>
            <p className="text-sm font-medium text-emerald-300">
              Mieux que {betterThanPct} % des utilisateurs
            </p>
          </>
        ) : (
          <p className="text-lg font-bold text-slate-200">Classement en attente de comparaisons</p>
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
          <p className="text-[11px] text-slate-400">Duels</p>
          <p className="text-lg font-bold text-white">{duelsCount}</p>
        </div>
        <div className="bg-slate-950/70 rounded-xl p-2.5">
          <p className="text-[11px] text-slate-400">Victoires</p>
          <p className="text-lg font-bold text-white">
            {winRate !== null ? `${winRate} %` : '-'}
          </p>
        </div>
        <div className="bg-slate-950/70 rounded-xl p-2.5">
          <p className="text-[11px] text-slate-400">Stabilité</p>
          <p className="text-lg font-bold text-indigo-300">{stabilityPct} %</p>
        </div>
      </div>

      <p className="text-[11px] text-slate-400 text-center">
        Indice Glicko-2 : <strong className="text-slate-200">{Math.round(rating)}</strong> (±
        {Math.round(rd)})
        {segmentCount > 1 ? ` · ${segmentCount} profils vérifiés dans ta catégorie` : ''}
      </p>
    </div>
  );
}
