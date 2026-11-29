// PAGE D'ACCUEIL : connexion exclusive via Google OAuth (Supabase Auth)
'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';

function GoogleAuthCard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(() =>
    searchParams.get('error') === 'auth'
      ? 'La connexion Google a échoué ou a été annulée. Réessaie.'
      : null
  );

  useEffect(() => {
    let cancelled = false;

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (cancelled) return;
      if (user) {
        router.replace('/profile');
      } else {
        setChecking(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) router.replace('/profile');
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [router]);

  const handleGoogleSignIn = async () => {
    if (submitting) return;
    setSubmitting(true);
    setErrorMessage(null);

    const nextParam = searchParams.get('next');
    const nextPath =
      nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//')
        ? nextParam
        : '/profile';

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        queryParams: {
          access_type: 'offline',
          prompt: 'select_account',
        },
      },
    });

    if (error) {
      setErrorMessage(`Erreur de connexion Google : ${error.message}`);
      setSubmitting(false);
    }
  };

  if (checking) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-400 flex items-center justify-center">
        Chargement...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl">
        <div className="text-center mb-6">
          <span className="inline-block text-xs font-semibold uppercase tracking-wider text-indigo-400 bg-indigo-950/60 border border-indigo-800/60 px-3 py-1 rounded-full mb-3">
            Duels Glicko-2 &amp; Profils Vérifiés
          </span>
          <h1 className="text-3xl font-bold text-white mb-2">RateMe</h1>
          <p className="text-slate-400 text-sm leading-relaxed">
            Compare des profils vérifiés en duels A vs B, fais monter ton indice de fiabilité et
            découvre ton classement réel.
          </p>
        </div>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={submitting}
          className="w-full flex items-center justify-center gap-3 bg-white hover:bg-slate-100 text-slate-900 font-semibold py-3 px-4 rounded-xl transition disabled:opacity-60 cursor-pointer shadow-md"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
            />
            <path
              fill="#34A853"
              d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
            />
            <path
              fill="#EA4335"
              d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
            />
          </svg>
          {submitting ? 'Redirection vers Google...' : 'Continuer avec Google'}
        </button>

        {errorMessage && (
          <p className="mt-4 text-sm text-center font-medium text-red-400">{errorMessage}</p>
        )}

        <div className="mt-6 pt-6 border-t border-slate-800 space-y-2.5 text-xs text-slate-400">
          <p className="flex items-center gap-2">
            <span>🛡️</span>
            <span>Connexion exclusive via Google pour limiter les faux comptes.</span>
          </p>
          <p className="flex items-center gap-2">
            <span>📸</span>
            <span>Vérification faciale par selfie en direct 100 % locale (jamais enregistrée).</span>
          </p>
          <p className="flex items-center gap-2">
            <span>⚡</span>
            <span>Duels A vs B propulsés par Glicko-2 · Statistiques débloquées dès 15 duels.</span>
          </p>
        </div>
      </div>
    </main>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-950 text-slate-400 flex items-center justify-center">
          Chargement...
        </main>
      }
    >
      <GoogleAuthCard />
    </Suspense>
  );
}
