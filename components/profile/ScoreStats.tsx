// DASHBOARD STATISTIQUES GLICKO-2 AVEC DEBLOCAGE AU QUOTA (15 DUELS)
import Link from 'next/link';
import { glickoToNormalizedScore, rdToPrecisionPct } from '@/lib/glicko';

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
  const remaining = Math.max(0, quotaRequired - votesCastCount);
  const quotaPct = Math.min(100, Math.round((votesCastCount / quotaRequired) * 100));

  if (!isUnlocked) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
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
          Participe encore à <strong className="text-white">{remaining} duel{remaining > 1 ? 's' : ''}</strong>{' '}
          pour débloquer ta note normalisée, ton percentile (Top %) et ta courbe de classement
          Glicko-2.
        </p>

        <Link
          href="/vote"
          className="block w-full text-center py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-lg transition"
        >
          Voter en duels ({votesCastCount}/{quotaRequired})
        </Link>
      </div>
    );
  }

  if (!hasPhoto || !isVerified) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 text-center space-y-2">
        <p className="text-sm font-medium text-slate-200">
          {!hasPhoto
            ? 'Ajoute une photo vérifiée par selfie pour recevoir ton score Glicko-2.'
            : 'Ta photo actuelle n\u2019est pas encore vérifiée par selfie.'}
        </p>
        <p className="text-xs text-slate-400">
          Quota atteint ({votesCastCount} duels votés) : dès que ta photo vérifiée reçoit des duels,
          tes statistiques apparaîtront ici.
        </p>
      </div>
    );
  }

  const hasDuels = duelsCount > 0 && rating !== null && rd !== null;
  const normalizedScore = hasDuels ? glickoToNormalizedScore(rating) : 0;
  const precisionPct = hasDuels ? rdToPrecisionPct(rd) : 0;
  const winRate =
    hasDuels && winsCount !== null ? Math.round((winsCount / duelsCount) * 100) : null;
  const topPct = percentile !== null ? Math.max(1, 100 - percentile) : null;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5">
      <div>
        <div className="flex justify-between items-baseline mb-2">
          <span className="text-sm text-slate-400">Note normalisée (Glicko-2)</span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-indigo-400">
              {hasDuels ? `${normalizedScore.toFixed(1)} / 100` : '- / 100'}
            </span>
          </div>
        </div>

        <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-500 transition-all"
            style={{ width: `${hasDuels ? normalizedScore : 0}%` }}
          />
        </div>

        <div className="flex items-center justify-between mt-3">
          {topPct !== null ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 bg-emerald-950/60 border border-emerald-800/70 px-2.5 py-1 rounded-full">
              🏆 Top {topPct} % de ta catégorie
            </span>
          ) : (
            <span className="text-xs text-slate-400">
              {hasDuels
                ? 'Classement en cours de calcul...'
                : 'En attente de tes premiers duels.'}
            </span>
          )}

          {hasDuels && (
            <span className="text-xs text-slate-400">
              Glicko-2 : <strong className="text-slate-200">{Math.round(rating)}</strong> ±{' '}
              {Math.round(rd)}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-800 text-center">
        <div className="bg-slate-950/70 rounded-lg p-2.5">
          <p className="text-xs text-slate-400">Duels</p>
          <p className="text-lg font-bold text-white">{duelsCount}</p>
        </div>
        <div className="bg-slate-950/70 rounded-lg p-2.5">
          <p className="text-xs text-slate-400">Victoires</p>
          <p className="text-lg font-bold text-white">
            {winRate !== null ? `${winRate} %` : '-'}
          </p>
        </div>
        <div className="bg-slate-950/70 rounded-lg p-2.5">
          <p className="text-xs text-slate-400">Précision</p>
          <p className="text-lg font-bold text-indigo-300">
            {hasDuels ? `${precisionPct} %` : '-'}
          </p>
        </div>
      </div>

      {segmentCount > 1 && topPct !== null && (
        <p className="text-xs text-slate-400 text-center">
          Comparé à {segmentCount} profils vérifiés dans ta catégorie.
        </p>
      )}
    </div>
  );
}
