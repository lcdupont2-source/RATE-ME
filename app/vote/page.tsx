// PAGE DUELS : comparaison binaire Photo A vs Photo B + moteur Glicko-2 + quota 15 duels
'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { REQUIRED_DUELS_QUOTA, reliabilityTo100 } from '@/lib/glicko';

type DuelPhoto = {
  id: string;
  image_url: string;
  pseudo: string | null;
  age: number | null;
  is_public: boolean;
};

type DuelPair = {
  a: DuelPhoto;
  b: DuelPhoto;
  segment: string;
};

type RawDuelPairRow = {
  photo_a_id: string;
  photo_a_url: string;
  photo_a_pseudo: string | null;
  photo_a_age: number | null;
  photo_a_is_public: boolean;
  photo_b_id: string;
  photo_b_url: string;
  photo_b_pseudo: string | null;
  photo_b_age: number | null;
  photo_b_is_public: boolean;
  segment: string;
};

type SubmitDuelRow = {
  winner_rating: number;
  loser_rating: number;
  picked_favorite: boolean;
  expected_prob: number;
  votes_cast_count: number;
  new_reliability: number | string;
};

const REPORT_REASONS = [
  { value: 'not_a_person', label: 'Ne correspond pas à une personne' },
  { value: 'nudity', label: 'Nudité' },
  { value: 'violence', label: 'Contenu violent' },
  { value: 'age', label: 'Âge (personne mineure)' },
  { value: 'other', label: 'Autre raison' },
];

type DuelLoadResult =
  | { status: 'logged_out' }
  | { status: 'needs_profile'; votesCastCount: number }
  | { status: 'error'; message: string }
  | { status: 'ok'; pairs: DuelPair[]; votesCastCount: number; reliability: number };

async function fetchDuelPool(): Promise<DuelLoadResult> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { status: 'logged_out' };

  const [{ data: profileRow }, { data: rawPairs, error: pairsError }] = await Promise.all([
    supabase
      .from('profiles')
      .select('gender, votes_cast_count, reliability')
      .eq('id', user.id)
      .single(),
    supabase.rpc('get_duel_pairs', { p_limit: 12 }),
  ]);

  const votesCastCount = Number(profileRow?.votes_cast_count ?? 0);
  const reliability = Number(profileRow?.reliability ?? 1);

  if (!profileRow?.gender) {
    return { status: 'needs_profile', votesCastCount };
  }

  if (pairsError) {
    console.error(pairsError);
    return { status: 'error', message: 'Erreur lors du chargement des duels.' };
  }

  const pairs: DuelPair[] = ((rawPairs ?? []) as RawDuelPairRow[]).map((row) => ({
    a: {
      id: row.photo_a_id,
      image_url: row.photo_a_url,
      pseudo: row.photo_a_pseudo,
      age: row.photo_a_age,
      is_public: row.photo_a_is_public ?? true,
    },
    b: {
      id: row.photo_b_id,
      image_url: row.photo_b_url,
      pseudo: row.photo_b_pseudo,
      age: row.photo_b_age,
      is_public: row.photo_b_is_public ?? true,
    },
    segment: row.segment,
  }));

  return { status: 'ok', pairs, votesCastCount, reliability };
}

export default function VotePage() {
  const [pair, setPair] = useState<DuelPair | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggedOut, setLoggedOut] = useState(false);
  const [needsProfile, setNeedsProfile] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedSide, setSelectedSide] = useState<'a' | 'b' | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);
  const [votesCastCount, setVotesCastCount] = useState(0);
  const [reliability, setReliability] = useState(1.0);
  const [zoomUrl, setZoomUrl] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<DuelPhoto | null>(null);
  const [reportReason, setReportReason] = useState<string | null>(null);
  const [reporting, setReporting] = useState(false);

  const queueRef = useRef<DuelPair[]>([]);

  const preloadNextPair = useCallback(() => {
    const next = queueRef.current[0];
    if (next && typeof window !== 'undefined') {
      const imgA = new window.Image();
      imgA.src = next.a.image_url;
      const imgB = new window.Image();
      imgB.src = next.b.image_url;
    }
  }, []);

  const showPair = useCallback(
    (nextPair: DuelPair) => {
      setLoggedOut(false);
      setNeedsProfile(false);
      setPair(nextPair);
      setSelectedSide(null);
      setZoomUrl(null);
      setReportTarget(null);
      setReportReason(null);
      setLoading(false);
      preloadNextPair();
    },
    [preloadNextPair]
  );

  const loadNextPair = useCallback(async () => {
    setMessage(null);

    const queued = queueRef.current.shift();
    if (queued) {
      showPair(queued);
      return;
    }

    setLoading(true);
    const pool = await fetchDuelPool();
    if (pool.status === 'logged_out') {
      setLoggedOut(true);
      setPair(null);
      setLoading(false);
      return;
    }
    if (pool.status === 'needs_profile') {
      setNeedsProfile(true);
      setVotesCastCount(pool.votesCastCount);
      setPair(null);
      setLoading(false);
      return;
    }
    if (pool.status === 'error') {
      setPair(null);
      setMessage(pool.message);
      setLoading(false);
      return;
    }

    setVotesCastCount(pool.votesCastCount);
    setReliability(pool.reliability);
    queueRef.current = pool.pairs;
    const pick = queueRef.current.shift();
    if (!pick) {
      setPair(null);
      setLoading(false);
      return;
    }
    showPair(pick);
  }, [showPair]);

  useEffect(() => {
    let cancelled = false;
    fetchDuelPool().then((pool) => {
      if (cancelled) return;
      if (pool.status === 'logged_out') {
        setLoggedOut(true);
        setPair(null);
        setLoading(false);
        return;
      }
      if (pool.status === 'needs_profile') {
        setNeedsProfile(true);
        setVotesCastCount(pool.votesCastCount);
        setPair(null);
        setLoading(false);
        return;
      }
      if (pool.status === 'error') {
        setPair(null);
        setMessage(pool.message);
        setLoading(false);
        return;
      }

      setVotesCastCount(pool.votesCastCount);
      setReliability(pool.reliability);
      queueRef.current = pool.pairs;
      const pick = queueRef.current.shift();
      if (!pick) {
        setPair(null);
        setLoading(false);
        return;
      }
      showPair(pick);
    });

    return () => {
      cancelled = true;
    };
  }, [showPair]);

  const handleChoose = useCallback(
    async (side: 'a' | 'b') => {
      if (!pair || submitting) return;
      setSubmitting(true);
      setSelectedSide(side);
      setMessage(null);

      const winnerId = side === 'a' ? pair.a.id : pair.b.id;

      const { data, error } = await supabase.rpc('submit_duel', {
        p_photo_a_id: pair.a.id,
        p_photo_b_id: pair.b.id,
        p_winner_id: winnerId,
      });

      if (error) {
        setSubmitting(false);
        setSelectedSide(null);
        // 23505 = duel deja vote : on passe directement au suivant
        if (error.code === '23505') {
          loadNextPair();
          return;
        }
        setMessage(`Erreur : ${error.message}`);
        return;
      }

      const row = (Array.isArray(data) ? data[0] : data) as SubmitDuelRow | undefined;
      if (row) {
        setVotesCastCount(Number(row.votes_cast_count));
        const newRel = Number(row.new_reliability);
        setReliability(newRel);
        setLastFeedback(
          row.picked_favorite
            ? `En phase avec le consensus · Fiabilité ${reliabilityTo100(newRel)}/100`
            : `Vote enregistré · Fiabilité ${reliabilityTo100(newRel)}/100`
        );
      }

      // Petit flash visuel rapide avant le duel suivant
      setTimeout(() => {
        setSubmitting(false);
        loadNextPair();
      }, 180);
    },
    [pair, submitting, loadNextPair]
  );

  // Raccourcis clavier rapides : Fleche gauche / A / 1 -> Photo A, Fleche droite / B / 2 -> Photo B
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setZoomUrl(null);
        setReportTarget(null);
        return;
      }

      if (zoomUrl || reportTarget || submitting || !pair) return;

      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const key = e.key.toLowerCase();
      if (e.key === 'ArrowLeft' || key === 'a' || key === '1') {
        e.preventDefault();
        handleChoose('a');
      } else if (e.key === 'ArrowRight' || key === 'b' || key === '2') {
        e.preventDefault();
        handleChoose('b');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [zoomUrl, reportTarget, submitting, pair, handleChoose]);

  const handleReport = async () => {
    if (!reportTarget || !reportReason) return;

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    setReporting(true);

    const { error } = await supabase.from('reports').insert({
      photo_id: reportTarget.id,
      reporter_id: user.id,
      reason: reportReason,
    });

    setReporting(false);

    if (error && error.code !== '23505') {
      setReportTarget(null);
      setMessage(`Erreur lors du signalement : ${error.message}`);
      return;
    }

    // Retire la photo signalée de la file locale
    const reportedId = reportTarget.id;
    queueRef.current = queueRef.current.filter(
      (p) => p.a.id !== reportedId && p.b.id !== reportedId
    );
    setReportTarget(null);
    setReportReason(null);
    loadNextPair();
  };

  const quotaPct = Math.min(100, Math.round((votesCastCount / REQUIRED_DUELS_QUOTA) * 100));
  const unlocked = votesCastCount >= REQUIRED_DUELS_QUOTA;

  if (loading) {
    return <div className="flex justify-center items-center h-64 text-slate-400">Chargement des duels...</div>;
  }

  if (loggedOut) {
    return (
      <div className="max-w-md mx-auto text-center py-16 px-4 space-y-4">
        <p className="text-lg text-slate-300">Connecte-toi avec Google pour participer aux duels.</p>
        <Link
          href="/"
          className="inline-block px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-lg transition"
        >
          Connexion Google
        </Link>
      </div>
    );
  }

  if (needsProfile) {
    return (
      <div className="max-w-md mx-auto text-center py-16 px-4 space-y-4">
        <p className="text-lg font-semibold text-white">Complète ton profil avant de voter</p>
        <p className="text-sm text-slate-400">
          Indique ton genre et tes préférences dans ton profil pour accéder aux duels de ta
          catégorie.
        </p>
        <Link
          href="/profile"
          className="inline-block px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-lg transition"
        >
          Compléter mon profil
        </Link>
      </div>
    );
  }

  if (!pair) {
    return (
      <div className="max-w-md mx-auto text-center py-16 px-4 space-y-4">
        {message ? (
          <>
            <p className="text-sm text-red-400">{message}</p>
            <button
              type="button"
              onClick={loadNextPair}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-lg transition cursor-pointer"
            >
              Réessayer
            </button>
          </>
        ) : (
          <>
            <p className="text-lg font-semibold text-white">Plus aucun duel disponible pour le moment</p>
            <p className="text-sm text-slate-400">
              Tu as déjà jugé tous les duels de photos vérifiées disponibles dans ta catégorie.
              Reviens bientôt ou consulte ton profil !
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={loadNextPair}
                className="px-4 py-2 border border-slate-700 hover:bg-slate-800 text-slate-200 text-sm font-medium rounded-lg transition cursor-pointer"
              >
                Actualiser
              </button>
              <Link
                href="/profile"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-lg transition"
              >
                Voir mon profil
              </Link>
            </div>
          </>
        )}
      </div>
    );
  }

  const renderCard = (cardPhoto: DuelPhoto, side: 'a' | 'b', shortcutLabel: string) => {
    const isPicked = selectedSide === side;
    const isOtherPicked = selectedSide !== null && selectedSide !== side;

    return (
      <div
        role="button"
        tabIndex={0}
        onClick={() => handleChoose(side)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleChoose(side);
          }
        }}
        className={`relative rounded-2xl overflow-hidden border-2 transition-all duration-150 cursor-pointer group select-none ${
          isPicked
            ? 'border-indigo-400 scale-[1.01] ring-4 ring-indigo-500/30'
            : isOtherPicked
            ? 'border-slate-800 opacity-50 scale-[0.99]'
            : 'border-slate-800 hover:border-indigo-500/80 hover:shadow-xl hover:shadow-indigo-950/40'
        }`}
      >
        <img
          src={cardPhoto.image_url}
          alt={side === 'a' ? 'Photo A' : 'Photo B'}
          className="w-full h-[26rem] sm:h-[30rem] object-cover"
        />

        <div className="absolute top-3 left-3 z-10 flex items-center gap-2">
          <span className="bg-black/70 text-white text-xs font-bold px-2.5 py-1 rounded-full border border-white/15">
            {side === 'a' ? 'A' : 'B'} · {shortcutLabel}
          </span>
        </div>

        <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setZoomUrl(cardPhoto.image_url);
            }}
            aria-label="Agrandir la photo"
            className="bg-black/65 hover:bg-black/85 text-white text-xs px-2.5 py-1.5 rounded-full transition cursor-pointer"
          >
            🔍
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setReportTarget(cardPhoto);
              setReportReason(null);
            }}
            aria-label="Signaler cette photo"
            className="bg-black/65 hover:bg-red-600 text-white text-xs px-2.5 py-1.5 rounded-full transition cursor-pointer"
          >
            🚩
          </button>
        </div>

        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/35 to-transparent pointer-events-none" />

        <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between pointer-events-none">
          <div>
            <p className="text-lg font-semibold text-white drop-shadow">
              {cardPhoto.is_public && cardPhoto.pseudo
                ? `${cardPhoto.pseudo}${cardPhoto.age ? `, ${cardPhoto.age} ans` : ''}`
                : 'Profil anonyme'}
            </p>
            <p className="text-xs text-emerald-300 font-medium">✓ Photo vérifiée</p>
          </div>
          <span className="px-3 py-1.5 rounded-lg bg-indigo-600/90 group-hover:bg-indigo-500 text-white text-xs font-semibold transition">
            Choisir
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 w-full">
      {/* Barre de progression du quota (15 duels) */}
      <div className="mb-6 bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex-1 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-200">
              {unlocked
                ? `🎉 Statistiques débloquées (${votesCastCount} duels votés)`
                : `Débloque tes statistiques : ${votesCastCount} / ${REQUIRED_DUELS_QUOTA} duels`}
            </span>
            <span className="text-slate-400">
              Fiabilité : <strong className="text-indigo-400">{reliabilityTo100(reliability)}/100</strong>
            </span>
          </div>
          {!unlocked && (
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-500 transition-all"
                style={{ width: `${quotaPct}%` }}
              />
            </div>
          )}
        </div>

        {unlocked && (
          <Link
            href="/profile"
            className="shrink-0 text-center px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition"
          >
            Voir mes stats
          </Link>
        )}
      </div>

      <div className="text-center mb-5">
        <h1 className="text-xl sm:text-2xl font-bold text-white">Qui préfères-tu ?</h1>
        <p className="text-xs text-slate-400 mt-1">
          Clique sur une photo ou utilise les flèches <kbd className="px-1.5 py-0.5 bg-slate-800 rounded text-slate-200">←</kbd>{' '}
          / <kbd className="px-1.5 py-0.5 bg-slate-800 rounded text-slate-200">→</kbd> du clavier.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 relative">
        {renderCard(pair.a, 'a', '←')}
        {renderCard(pair.b, 'b', '→')}

        <div className="hidden sm:flex items-center justify-center absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-slate-950 border-2 border-indigo-500 text-white text-xs font-extrabold shadow-lg pointer-events-none">
          VS
        </div>
      </div>

      {lastFeedback && (
        <p className="mt-4 text-center text-xs text-indigo-300">{lastFeedback}</p>
      )}

      {message && (
        <p className="mt-4 text-center text-sm text-red-400">{message}</p>
      )}

      <p className="mt-6 text-center text-xs text-slate-400">
        ⚡ Moteur Glicko-2 : chaque duel ajuste dynamiquement le classement en pondérant ton vote
        par ton score de fiabilité.
      </p>

      {zoomUrl && (
        <div
          onClick={() => setZoomUrl(null)}
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 cursor-zoom-out"
        >
          <img
            src={zoomUrl}
            alt="Photo agrandie"
            className="max-w-full max-h-full object-contain rounded-lg"
          />
          <button
            type="button"
            onClick={() => setZoomUrl(null)}
            className="absolute top-4 right-4 text-white bg-black/50 hover:bg-black/70 rounded-full w-10 h-10 flex items-center justify-center text-xl transition cursor-pointer"
          >
            &times;
          </button>
        </div>
      )}

      {reportTarget && (
        <div
          onClick={() => setReportTarget(null)}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-900 border border-slate-800 text-slate-100 rounded-xl p-6 w-full max-w-sm shadow-xl"
          >
            <h2 className="text-lg font-bold mb-1 text-white">Signaler cette photo</h2>
            <p className="text-sm text-slate-400 mb-4">Pourquoi signales-tu cette photo ?</p>

            <div className="space-y-2 mb-6">
              {REPORT_REASONS.map((reason) => (
                <label
                  key={reason.value}
                  className={`flex items-center gap-3 border rounded-lg px-3 py-2 cursor-pointer transition ${
                    reportReason === reason.value
                      ? 'border-indigo-500 bg-indigo-950/60'
                      : 'border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  <input
                    type="radio"
                    name="report-reason"
                    value={reason.value}
                    checked={reportReason === reason.value}
                    onChange={() => setReportReason(reason.value)}
                    className="accent-indigo-500"
                  />
                  <span className="text-sm text-slate-200">{reason.label}</span>
                </label>
              ))}
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="flex-1 py-2 border border-slate-700 rounded-lg text-slate-300 hover:bg-slate-800 transition cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleReport}
                disabled={!reportReason || reporting}
                className="flex-1 py-2 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-500 disabled:opacity-50 transition cursor-pointer"
              >
                {reporting ? 'Envoi...' : 'Signaler'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
