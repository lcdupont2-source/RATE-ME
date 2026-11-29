// PAGE DUELS : design smartphone-first (portrait haut vs portrait bas sans scroll) + Glicko-2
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
  const [toast, setToast] = useState<{ text: string; tone: 'info' | 'warn' } | null>(null);
  const [votesCastCount, setVotesCastCount] = useState(0);
  const [reliability, setReliability] = useState(1.0);
  const [zoomUrl, setZoomUrl] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<DuelPhoto | null>(null);
  const [reportReason, setReportReason] = useState<string | null>(null);
  const [reporting, setReporting] = useState(false);

  const queueRef = useRef<DuelPair[]>([]);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((text: string, tone: 'info' | 'warn' = 'info') => {
    setToast({ text, tone });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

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

      const prevVotes = votesCastCount;
      const winnerId = side === 'a' ? pair.a.id : pair.b.id;

      const { data, error } = await supabase.rpc('submit_duel', {
        p_photo_a_id: pair.a.id,
        p_photo_b_id: pair.b.id,
        p_winner_id: winnerId,
      });

      if (error) {
        setSubmitting(false);
        setSelectedSide(null);
        if (error.code === '23505') {
          loadNextPair();
          return;
        }
        setMessage(`Erreur : ${error.message}`);
        return;
      }

      const row = (Array.isArray(data) ? data[0] : data) as SubmitDuelRow | undefined;
      if (row) {
        const nextVotes = Number(row.votes_cast_count);
        const newRel = Number(row.new_reliability);
        setVotesCastCount(nextVotes);
        setReliability(newRel);

        if (nextVotes === prevVotes) {
          showToast('Clic trop rapide ou répétitif — vote neutralisé', 'warn');
        } else if (nextVotes === REQUIRED_DUELS_QUOTA) {
          showToast('🎉 15 duels atteints ! Tes statistiques sont débloquées.', 'info');
        }
      }

      setTimeout(() => {
        setSubmitting(false);
        loadNextPair();
      }, 150);
    },
    [pair, submitting, votesCastCount, loadNextPair, showToast]
  );

  // Raccourcis clavier (desktop) : Haut / Gauche / A / 1 -> Photo A, Bas / Droite / B / 2 -> Photo B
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
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || key === 'a' || key === '1') {
        e.preventDefault();
        handleChoose('a');
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || key === 'b' || key === '2') {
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
    return (
      <div className="flex justify-center items-center h-64 text-slate-400 text-sm">
        Chargement des duels...
      </div>
    );
  }

  if (loggedOut) {
    return (
      <div className="max-w-md mx-auto text-center py-16 px-4 space-y-4">
        <p className="text-base text-slate-300">Connecte-toi avec Google pour participer aux duels.</p>
        <Link
          href="/"
          className="inline-block px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl transition"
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
          className="inline-block px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl transition"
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
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl transition cursor-pointer"
            >
              Réessayer
            </button>
          </>
        ) : (
          <>
            <p className="text-lg font-semibold text-white">Plus aucun duel disponible</p>
            <p className="text-sm text-slate-400">
              Tu as jugé tous les duels de photos vérifiées disponibles dans ta catégorie. Reviens
              bientôt ou consulte ton classement !
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={loadNextPair}
                className="px-4 py-2.5 border border-slate-700 hover:bg-slate-800 text-slate-200 text-sm font-medium rounded-xl transition cursor-pointer"
              >
                Actualiser
              </button>
              <Link
                href="/profile"
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl transition"
              >
                Mon profil
              </Link>
            </div>
          </>
        )}
      </div>
    );
  }

  const renderCard = (cardPhoto: DuelPhoto, side: 'a' | 'b') => {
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
        className={`relative h-full sm:h-[30rem] rounded-2xl overflow-hidden border-2 transition-all duration-150 cursor-pointer group select-none active:scale-[0.985] ${
          isPicked
            ? 'border-indigo-400 ring-4 ring-indigo-500/35'
            : isOtherPicked
            ? 'border-slate-800 opacity-50'
            : 'border-slate-800 hover:border-indigo-500/80'
        }`}
      >
        <img
          src={cardPhoto.image_url}
          alt={side === 'a' ? 'Portrait du haut' : 'Portrait du bas'}
          className="w-full h-full object-cover object-[center_20%]"
        />

        {/* Actions discrètes en haut à droite */}
        <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setZoomUrl(cardPhoto.image_url);
            }}
            aria-label="Agrandir la photo"
            className="w-8 h-8 flex items-center justify-center bg-black/60 hover:bg-black/85 text-white text-xs rounded-full backdrop-blur-xs transition cursor-pointer"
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
            className="w-8 h-8 flex items-center justify-center bg-black/60 hover:bg-red-600 text-white text-xs rounded-full backdrop-blur-xs transition cursor-pointer"
          >
            🚩
          </button>
        </div>

        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/80 via-black/35 to-transparent pointer-events-none" />

        <div className="absolute inset-x-0 bottom-0 px-3.5 py-2.5 flex items-end justify-between pointer-events-none">
          <div className="min-w-0">
            <p className="text-base sm:text-lg font-semibold text-white drop-shadow truncate">
              {cardPhoto.is_public && cardPhoto.pseudo
                ? `${cardPhoto.pseudo}${cardPhoto.age ? `, ${cardPhoto.age} ans` : ''}`
                : 'Profil anonyme'}
            </p>
            <p className="text-[11px] text-emerald-300 font-medium">✓ Vérifié</p>
          </div>
          <span className="shrink-0 px-3 py-1 rounded-full bg-indigo-600/90 group-hover:bg-indigo-500 text-white text-xs font-semibold shadow">
            Choisir
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="h-[calc(100dvh-7rem)] sm:h-auto max-w-4xl mx-auto px-2.5 sm:px-4 pt-2 pb-2 sm:py-6 w-full flex flex-col overflow-hidden sm:overflow-visible">
      {/* Bandeau compact : quota 15 duels + fiabilité */}
      <div className="shrink-0 mb-2 sm:mb-5 bg-slate-900/90 border border-slate-800 rounded-xl px-3 py-2 sm:p-3.5 flex items-center justify-between gap-3">
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center justify-between text-[11px] sm:text-xs gap-2">
            <span className="font-medium text-slate-200 truncate">
              {unlocked
                ? `🎉 Stats débloquées (${votesCastCount} duels)`
                : `Stats : ${votesCastCount} / ${REQUIRED_DUELS_QUOTA} duels`}
            </span>
            <span className="shrink-0 text-slate-400">
              Fiabilité <strong className="text-indigo-400">{reliabilityTo100(reliability)}%</strong>
            </span>
          </div>
          {!unlocked && (
            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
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
            className="shrink-0 px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition"
          >
            Mon rang
          </Link>
        )}
      </div>

      {/* Consigne discrète sur desktop uniquement (sur smartphone tout l'écran est dédié aux 2 portraits) */}
      <p className="hidden sm:block text-center text-xs text-slate-400 mb-3">
        Fie-toi à ta première impression · Touche un portrait ou utilise{' '}
        <kbd className="px-1.5 py-0.5 bg-slate-800 rounded text-slate-200">←</kbd>{' '}
        <kbd className="px-1.5 py-0.5 bg-slate-800 rounded text-slate-200">→</kbd>
      </p>

      {/* Arène de duel : HAUT vs BAS sur smartphone (sans scroll), CÔTE À CÔTE sur desktop */}
      <div className="flex-1 min-h-0 grid grid-rows-2 sm:grid-rows-1 sm:grid-cols-2 gap-2 sm:gap-4 relative">
        {renderCard(pair.a, 'a')}
        {renderCard(pair.b, 'b')}

        <div className="flex items-center justify-center absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-slate-950 border-2 border-indigo-500 text-white text-xs font-extrabold shadow-xl pointer-events-none">
          VS
        </div>
      </div>

      {/* Toast flottant (ne décale jamais la mise en page smartphone) */}
      {toast && (
        <div
          className={`fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full text-xs font-medium shadow-xl border backdrop-blur ${
            toast.tone === 'warn'
              ? 'bg-amber-950/90 border-amber-700 text-amber-200'
              : 'bg-indigo-950/90 border-indigo-700 text-indigo-200'
          }`}
        >
          {toast.text}
        </div>
      )}

      {message && (
        <p className="shrink-0 mt-2 text-center text-xs text-red-400">{message}</p>
      )}

      {zoomUrl && (
        <div
          onClick={() => setZoomUrl(null)}
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4 cursor-zoom-out"
        >
          <img
            src={zoomUrl}
            alt="Photo agrandie"
            className="max-w-full max-h-full object-contain rounded-lg"
          />
          <button
            type="button"
            onClick={() => setZoomUrl(null)}
            className="absolute top-4 right-4 text-white bg-black/60 hover:bg-black/80 rounded-full w-10 h-10 flex items-center justify-center text-xl transition cursor-pointer"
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
            className="bg-slate-900 border border-slate-800 text-slate-100 rounded-2xl p-6 w-full max-w-sm shadow-xl"
          >
            <h2 className="text-lg font-bold mb-1 text-white">Signaler cette photo</h2>
            <p className="text-sm text-slate-400 mb-4">Pourquoi signales-tu cette photo ?</p>

            <div className="space-y-2 mb-6">
              {REPORT_REASONS.map((reason) => (
                <label
                  key={reason.value}
                  className={`flex items-center gap-3 border rounded-xl px-3 py-2.5 cursor-pointer transition ${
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
                className="flex-1 py-2.5 border border-slate-700 rounded-xl text-slate-300 hover:bg-slate-800 transition cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleReport}
                disabled={!reportReason || reporting}
                className="flex-1 py-2.5 bg-red-600 text-white font-semibold rounded-xl hover:bg-red-500 disabled:opacity-50 transition cursor-pointer"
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
