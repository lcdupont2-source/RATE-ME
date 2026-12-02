// PAGE DUELS : design smartphone-first (portrait haut vs portrait bas sans scroll) — FR/EN
'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { REQUIRED_DUELS_QUOTA, reliabilityTo100 } from '@/lib/glicko';
import { useLanguage, translations } from '@/lib/i18n';

type DuelPhoto = {
  id: string;
  image_url: string;
  pseudo: string | null;
  age: number | null;
  is_public: boolean;
  face_x: number;
  face_y: number;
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
  photo_a_face_x: number | null;
  photo_a_face_y: number | null;
  photo_b_id: string;
  photo_b_url: string;
  photo_b_pseudo: string | null;
  photo_b_age: number | null;
  photo_b_is_public: boolean;
  photo_b_face_x: number | null;
  photo_b_face_y: number | null;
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

type DuelLoadResult =
  | { status: 'logged_out' }
  | { status: 'needs_photo'; hasUnverifiedPhoto: boolean }
  | { status: 'needs_profile'; votesCastCount: number }
  | { status: 'error' }
  | { status: 'ok'; pairs: DuelPair[]; votesCastCount: number; reliability: number };

async function fetchDuelPool(): Promise<DuelLoadResult> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user;
  if (!user) return { status: 'logged_out' };

  const [{ data: profileRow }, { data: myPhoto }, { data: rawPairs, error: pairsError }] =
    await Promise.all([
      supabase
        .from('profiles')
        .select('gender, votes_cast_count, reliability')
        .eq('id', user.id)
        .single(),
      supabase
        .from('photos')
        .select('id, is_verified, is_active')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase.rpc('get_duel_pairs_v2', { p_limit: 20 }),
    ]);

  if (!myPhoto || !myPhoto.is_verified || myPhoto.is_active === false) {
    return { status: 'needs_photo', hasUnverifiedPhoto: Boolean(myPhoto && !myPhoto.is_verified) };
  }

  const votesCastCount = Number(profileRow?.votes_cast_count ?? 0);
  const reliability = Number(profileRow?.reliability ?? 1);

  if (!profileRow?.gender) {
    return { status: 'needs_profile', votesCastCount };
  }

  if (pairsError) {
    console.error(pairsError);
    return { status: 'error' };
  }

  const pairs: DuelPair[] = ((rawPairs ?? []) as RawDuelPairRow[]).map((row) => ({
    a: {
      id: row.photo_a_id,
      image_url: row.photo_a_url,
      pseudo: row.photo_a_pseudo,
      age: row.photo_a_age,
      is_public: row.photo_a_is_public ?? true,
      face_x: Number(row.photo_a_face_x ?? 50),
      face_y: Number(row.photo_a_face_y ?? 22),
    },
    b: {
      id: row.photo_b_id,
      image_url: row.photo_b_url,
      pseudo: row.photo_b_pseudo,
      age: row.photo_b_age,
      is_public: row.photo_b_is_public ?? true,
      face_x: Number(row.photo_b_face_x ?? 50),
      face_y: Number(row.photo_b_face_y ?? 22),
    },
    segment: row.segment,
  }));

  return { status: 'ok', pairs, votesCastCount, reliability };
}

export default function VotePage() {
  const { locale } = useLanguage();
  const t = translations[locale].vote;

  const [pair, setPair] = useState<DuelPair | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggedOut, setLoggedOut] = useState(false);
  const [needsPhoto, setNeedsPhoto] = useState(false);
  const [hasUnverifiedPhoto, setHasUnverifiedPhoto] = useState(false);
  const [needsProfile, setNeedsProfile] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedSide, setSelectedSide] = useState<'a' | 'b' | null>(null);
  const [pickOutcome, setPickOutcome] = useState<'match' | 'minority' | 'neutral' | null>(null);
  const [exiting, setExiting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; tone: 'info' | 'warn' } | null>(null);
  const [votesCastCount, setVotesCastCount] = useState(0);
  const [reliability, setReliability] = useState(1.0);
  const [zoomUrl, setZoomUrl] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<DuelPhoto | null>(null);
  const [reportReason, setReportReason] = useState<string | null>(null);
  const [reporting, setReporting] = useState(false);
  const [privacyBlur, setPrivacyBlur] = useState(false);

  const queueRef = useRef<DuelPair[]>([]);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const blurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((text: string, tone: 'info' | 'warn' = 'info') => {
    setToast({ text, tone });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
    };
  }, []);

  // Floutage instantané dès perte de focus (outil Capture Windows, changement d'onglet/app)
  useEffect(() => {
    const handleBlur = () => setPrivacyBlur(true);
    const handleFocus = () => setPrivacyBlur(false);
    const handleVisibility = () => {
      setPrivacyBlur(document.hidden);
    };

    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const preloadNextPair = useCallback(() => {
    const next = queueRef.current[0];
    if (next && typeof window !== 'undefined') {
      const imgA = new window.Image();
      imgA.decoding = 'async';
      imgA.src = next.a.image_url;
      const imgB = new window.Image();
      imgB.decoding = 'async';
      imgB.src = next.b.image_url;
    }
  }, []);

  const showPair = useCallback(
    (nextPair: DuelPair) => {
      setLoggedOut(false);
      setNeedsPhoto(false);
      setNeedsProfile(false);
      setPair(nextPair);
      setSelectedSide(null);
      setPickOutcome(null);
      setExiting(false);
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
    if (pool.status === 'needs_photo') {
      setNeedsPhoto(true);
      setHasUnverifiedPhoto(pool.hasUnverifiedPhoto);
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
      setMessage(t.loadError);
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
  }, [showPair, t.loadError]);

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
      if (pool.status === 'needs_photo') {
        setNeedsPhoto(true);
        setHasUnverifiedPhoto(pool.hasUnverifiedPhoto);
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
        setMessage(t.loadError);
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
  }, [showPair, t.loadError]);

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
        setMessage(error.message);
        return;
      }

      const row = (Array.isArray(data) ? data[0] : data) as SubmitDuelRow | undefined;
      let outcome: 'match' | 'minority' | 'neutral' = 'neutral';

      if (row) {
        const nextVotes = Number(row.votes_cast_count);
        const newRel = Number(row.new_reliability);
        const expectedProb = Number(row.expected_prob ?? 0.5);
        setVotesCastCount(nextVotes);
        setReliability(newRel);

        // S'il existe déjà un écart significatif entre les deux scores, on indique la tendance
        if (Math.abs(expectedProb - 0.5) >= 0.04) {
          outcome = row.picked_favorite ? 'match' : 'minority';
        }

        if (nextVotes === prevVotes) {
          showToast(t.spamToast, 'warn');
        } else if (nextVotes === REQUIRED_DUELS_QUOTA) {
          showToast(t.unlockedToast, 'info');
        }
      }

      setPickOutcome(outcome);

      // Courte micro-animation colorée (340 ms) puis transition fluide vers la paire suivante
      setTimeout(() => {
        setExiting(true);
      }, 340);

      setTimeout(() => {
        setSubmitting(false);
        loadNextPair();
      }, 500);
    },
    [pair, submitting, votesCastCount, loadNextPair, showToast, t.spamToast, t.unlockedToast]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const lowerKey = e.key.toLowerCase();

      // Blocage des raccourcis d'enregistrement / impression (Ctrl/Cmd + S / P) et PrintScreen
      if ((e.ctrlKey || e.metaKey) && (lowerKey === 's' || lowerKey === 'p')) {
        e.preventDefault();
        return;
      }
      if (e.key === 'PrintScreen') {
        setPrivacyBlur(true);
        if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
        blurTimerRef.current = setTimeout(() => setPrivacyBlur(false), 1200);
        return;
      }

      if (e.key === 'Escape') {
        setZoomUrl(null);
        setReportTarget(null);
        return;
      }

      if (zoomUrl || reportTarget || submitting || !pair) return;

      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || lowerKey === 'a' || lowerKey === '1') {
        e.preventDefault();
        handleChoose('a');
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || lowerKey === 'b' || lowerKey === '2') {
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
      setMessage(error.message);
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
      <div className="flex justify-center items-center h-64 theme-muted text-sm">{t.loading}</div>
    );
  }

  if (loggedOut) {
    return (
      <div className="max-w-md mx-auto text-center py-16 px-4 space-y-4">
        <p className="text-base theme-body">{t.loggedOut}</p>
        <Link
          href="/"
          className="inline-block px-5 py-2.5 btn-accent text-sm font-semibold rounded-xl transition"
        >
          {t.googleBtn}
        </Link>
      </div>
    );
  }

  if (needsPhoto) {
    return (
      <div className="max-w-md mx-auto text-center py-16 px-5 space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl surface-card flex items-center justify-center text-2xl">
          📸
        </div>
        <p className="text-lg font-semibold theme-heading">{t.needsPhotoTitle}</p>
        <p className="text-sm theme-muted leading-relaxed">
          {hasUnverifiedPhoto ? t.needsPhotoVerifyDesc : t.needsPhotoDesc}
        </p>
        <Link
          href="/profile"
          className="inline-block px-5 py-2.5 btn-accent text-sm font-semibold rounded-xl transition"
        >
          {t.addPhotoBtn}
        </Link>
      </div>
    );
  }

  if (needsProfile) {
    return (
      <div className="max-w-md mx-auto text-center py-16 px-4 space-y-4">
        <p className="text-lg font-semibold theme-heading">{t.needsProfileTitle}</p>
        <p className="text-sm theme-muted">{t.needsProfileDesc}</p>
        <Link
          href="/profile"
          className="inline-block px-5 py-2.5 btn-accent text-sm font-semibold rounded-xl transition"
        >
          {t.completeProfileBtn}
        </Link>
      </div>
    );
  }

  if (!pair) {
    return (
      <div className="max-w-md mx-auto text-center py-16 px-4 space-y-4">
        {message ? (
          <>
            <p className="text-sm text-red-500">{message}</p>
            <button
              type="button"
              onClick={loadNextPair}
              className="px-5 py-2.5 btn-accent text-sm font-semibold rounded-xl transition cursor-pointer"
            >
              {t.retry}
            </button>
          </>
        ) : (
          <>
            <p className="text-lg font-semibold theme-heading">{t.emptyTitle}</p>
            <p className="text-sm theme-muted">{t.emptyDesc}</p>
            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={loadNextPair}
                className="px-4 py-2.5 theme-btn-secondary text-sm font-medium rounded-xl transition cursor-pointer"
              >
                {t.refresh}
              </button>
              <Link
                href="/profile"
                className="px-4 py-2.5 btn-accent text-sm font-semibold rounded-xl transition"
              >
                {t.myProfile}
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

    const pickedStyle =
      pickOutcome === 'match'
        ? 'border-emerald-400 ring-4 ring-emerald-500/35 shadow-lg shadow-emerald-500/20 scale-[1.01]'
        : pickOutcome === 'minority'
        ? 'border-amber-400/90 ring-4 ring-amber-500/30 shadow-lg shadow-amber-500/15 scale-[1.01]'
        : 'border-[#837ffb] ring-4 ring-[#4743bf]/40 scale-[1.01]';

    const outcomePill =
      pickOutcome === 'match'
        ? {
            label: t.consensusMatch,
            classes: 'bg-emerald-950/90 border-emerald-400/70 text-emerald-200',
          }
        : pickOutcome === 'minority'
        ? {
            label: t.consensusMinority,
            classes: 'bg-amber-950/90 border-amber-400/70 text-amber-200',
          }
        : pickOutcome === 'neutral'
        ? {
            label: t.consensusNeutral,
            classes: 'bg-black/85 border-white/40 text-white',
          }
        : null;

    return (
      <div
        role="button"
        tabIndex={0}
        onClick={() => handleChoose(side)}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleChoose(side);
          }
        }}
        className={`protected-media no-print-media relative h-full sm:h-[30rem] rounded-2xl overflow-hidden border-2 transition-all duration-300 ease-out cursor-pointer group select-none active:scale-[0.985] ${
          isPicked
            ? pickedStyle
            : isOtherPicked
            ? 'theme-duel-border opacity-40 scale-[0.985]'
            : 'theme-duel-border'
        }`}
      >
        <img
          src={cardPhoto.image_url}
          alt={side === 'a' ? 'Portrait A' : 'Portrait B'}
          draggable={false}
          decoding="async"
          fetchPriority="high"
          referrerPolicy="no-referrer"
          style={{ objectPosition: `${cardPhoto.face_x}% ${cardPhoto.face_y}%` }}
          className={`w-full h-full object-cover pointer-events-none select-none transition-all duration-200 ease-out ${
            privacyBlur
              ? 'blur-2xl scale-105 opacity-25'
              : isPicked
              ? 'scale-[1.03]'
              : 'group-hover:scale-[1.015]'
          }`}
        />

        {/* Voile transparent protecteur (bloque appui long iOS/Android & Google Lens) */}
        <div
          aria-hidden="true"
          onContextMenu={(e) => e.preventDefault()}
          className="absolute inset-0 z-[1]"
        />

        {/* Voile coloré discret au moment du vote */}
        {isPicked && pickOutcome && (
          <div
            aria-hidden="true"
            className={`absolute inset-0 pointer-events-none transition-opacity duration-200 ${
              pickOutcome === 'match'
                ? 'bg-emerald-500/12'
                : pickOutcome === 'minority'
                ? 'bg-amber-500/12'
                : 'bg-[#4743bf]/15'
            }`}
          />
        )}

        {/* Pastille discrète animée sur la photo choisie */}
        {isPicked && outcomePill && (
          <div
            className={`animate-pill-pop absolute left-1/2 top-1/2 z-20 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full border backdrop-blur-md text-[11px] sm:text-xs font-semibold shadow-xl pointer-events-none whitespace-nowrap ${outcomePill.classes}`}
          >
            {outcomePill.label}
          </div>
        )}

        <div className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5 z-10 flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setZoomUrl(cardPhoto.image_url);
            }}
            aria-label={t.zoomAria}
            className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center bg-black/60 hover:bg-black/85 text-white text-[11px] sm:text-xs rounded-full backdrop-blur-xs transition cursor-pointer"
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
            aria-label={t.reportAria}
            className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center bg-black/60 hover:bg-red-600 text-white text-[11px] sm:text-xs rounded-full backdrop-blur-xs transition cursor-pointer"
          >
            🚩
          </button>
        </div>

        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/75 via-black/30 to-transparent pointer-events-none" />

        <div className="absolute inset-x-0 bottom-0 px-2.5 py-2 sm:px-3.5 sm:py-2.5 pointer-events-none">
          <p className="text-sm sm:text-lg font-semibold text-white drop-shadow truncate">
            {cardPhoto.is_public && cardPhoto.pseudo
              ? `${cardPhoto.pseudo}${cardPhoto.age ? `, ${cardPhoto.age} ${t.yearsOld}` : ''}`
              : t.anonymous}
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="h-[calc(100dvh-7rem)] sm:h-auto max-w-4xl mx-auto px-2.5 sm:px-4 pt-2 pb-2 sm:py-6 w-full flex flex-col overflow-hidden sm:overflow-visible">
      <div className="shrink-0 mb-2 sm:mb-5 surface-card rounded-xl px-3 py-2 sm:p-3.5 flex items-center justify-between gap-3">
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center justify-between text-[11px] sm:text-xs gap-2">
            <span className="font-medium theme-body truncate">
              {unlocked
                ? t.statsUnlocked(votesCastCount)
                : t.statsProgress(votesCastCount, REQUIRED_DUELS_QUOTA)}
            </span>
            <span className="shrink-0 theme-muted">
              {t.reliability}{' '}
              <strong
                className={`inline-block transition-all duration-300 ${
                  pickOutcome === 'match'
                    ? 'text-emerald-500 scale-110'
                    : pickOutcome === 'minority'
                    ? 'text-amber-500 scale-105'
                    : 'theme-accent-text'
                }`}
              >
                {reliabilityTo100(reliability)}%
              </strong>
            </span>
          </div>
          {!unlocked && (
            <div className="w-full h-1.5 theme-track rounded-full overflow-hidden">
              <div
                className="h-full bar-accent transition-all"
                style={{ width: `${quotaPct}%` }}
              />
            </div>
          )}
        </div>

        {unlocked && (
          <Link
            href="/profile"
            className="shrink-0 px-3 py-1 btn-accent text-xs font-semibold rounded-lg transition"
          >
            {t.myRank}
          </Link>
        )}
      </div>

      <p className="hidden sm:block text-center text-xs theme-muted mb-3">
        {t.desktopHint}{' '}
        <kbd className="px-1.5 py-0.5 theme-tile rounded theme-heading">←</kbd>{' '}
        <kbd className="px-1.5 py-0.5 theme-tile rounded theme-heading">→</kbd>
      </p>

      <div
        key={`${pair.a.id}-${pair.b.id}`}
        className={`animate-duel-enter flex-1 min-h-0 my-auto max-h-[34rem] sm:max-h-none grid grid-cols-2 gap-2 sm:gap-4 relative transition-all duration-200 ease-out ${
          exiting ? 'opacity-0 scale-[0.985]' : 'opacity-100 scale-100'
        }`}
      >
        {renderCard(pair.a, 'a')}
        {renderCard(pair.b, 'b')}

        <div
          className={`flex items-center justify-center absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-11 sm:h-11 rounded-full border-2 text-[11px] sm:text-xs font-extrabold pointer-events-none transition-all duration-200 theme-vs-badge ${
            pickOutcome === 'match'
              ? '!border-emerald-400 scale-90 opacity-60'
              : pickOutcome === 'minority'
              ? '!border-amber-400 scale-90 opacity-60'
              : 'scale-100 opacity-100'
          }`}
        >
          VS
        </div>
      </div>

      {toast && (
        <div
          className={`fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full text-xs font-medium shadow-xl border backdrop-blur ${
            toast.tone === 'warn'
              ? 'bg-amber-950/90 border-amber-700 text-amber-200'
              : 'theme-pill-active border-white/20'
          }`}
        >
          {toast.text}
        </div>
      )}

      {message && <p className="shrink-0 mt-2 text-center text-xs text-red-500">{message}</p>}

      {zoomUrl && (
        <div
          onClick={() => setZoomUrl(null)}
          onContextMenu={(e) => e.preventDefault()}
          className="protected-media no-print-media fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4 cursor-zoom-out"
        >
          <div className="relative max-w-full max-h-full flex items-center justify-center">
            <img
              src={zoomUrl}
              alt="Zoom"
              draggable={false}
              referrerPolicy="no-referrer"
              className={`max-w-full max-h-[90dvh] object-contain rounded-lg pointer-events-none select-none transition-all duration-200 ${
                privacyBlur ? 'blur-2xl opacity-25' : ''
              }`}
            />
            <div
              aria-hidden="true"
              onContextMenu={(e) => e.preventDefault()}
              className="absolute inset-0 z-[1]"
            />
          </div>
          <button
            type="button"
            onClick={() => setZoomUrl(null)}
            className="absolute top-4 right-4 z-10 text-white bg-black/60 hover:bg-black/80 rounded-full w-10 h-10 flex items-center justify-center text-xl transition cursor-pointer"
          >
            &times;
          </button>
        </div>
      )}

      {reportTarget && (
        <div
          onClick={() => setReportTarget(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="surface-solid rounded-2xl p-6 w-full max-w-sm shadow-2xl"
          >
            <h2 className="text-lg font-bold mb-1 theme-heading">{t.reportTitle}</h2>
            <p className="text-sm theme-muted mb-4">{t.reportSubtitle}</p>

            <div className="space-y-2 mb-6">
              {t.reportReasons.map((reason) => (
                <label
                  key={reason.value}
                  className={`flex items-center gap-3 border rounded-xl px-3 py-2.5 cursor-pointer transition ${
                    reportReason === reason.value
                      ? 'theme-option-active'
                      : 'theme-option-idle'
                  }`}
                >
                  <input
                    type="radio"
                    name="report-reason"
                    value={reason.value}
                    checked={reportReason === reason.value}
                    onChange={() => setReportReason(reason.value)}
                    className="accent-current"
                  />
                  <span className="text-sm">{reason.label}</span>
                </label>
              ))}
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="flex-1 py-2.5 theme-btn-secondary rounded-xl transition cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={handleReport}
                disabled={!reportReason || reporting}
                className="flex-1 py-2.5 bg-red-600 text-white font-semibold rounded-xl hover:bg-red-500 disabled:opacity-50 transition cursor-pointer"
              >
                {reporting ? t.sending : t.reportBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
