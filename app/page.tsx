// PAGE D'ACCUEIL : présentation épurée, rassurante, bilingue (FR/EN) et connexion Google
'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useLanguage, translations } from '@/lib/i18n';

function GoogleLanding() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { locale } = useLanguage();
  const t = translations[locale].home;

  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const hasAuthParamError = searchParams.get('error') === 'auth';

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
      setErrorMessage(`${t.googleErrorPrefix} ${error.message}`);
      setSubmitting(false);
    }
  };

  if (checking) {
    return (
      <main className="flex-1 flex items-center justify-center text-slate-400 text-sm">
        {t.loading}
      </main>
    );
  }

  return (
    <main className="relative flex-1 overflow-hidden">
      {/* Halo lumineux discret en arrière-plan */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[34rem] h-[22rem] rounded-full bg-indigo-600/15 blur-3xl"
      />

      <div className="relative max-w-lg mx-auto px-5 py-10 sm:py-16 flex flex-col items-center">
        {/* Titre principal */}
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-center text-white leading-[1.12] mb-4">
          {t.headlineTop}
          <span className="block text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-violet-300 to-emerald-300">
            {t.headlineAccent}
          </span>
        </h1>

        <p className="text-center text-slate-300 text-sm sm:text-base leading-relaxed max-w-md mb-8">
          {t.subtitle}
        </p>

        {/* Carte de connexion rassurante */}
        <div className="w-full bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl shadow-black/40 backdrop-blur">
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={submitting}
            className="w-full flex items-center justify-center gap-3 bg-white hover:bg-slate-100 active:scale-[0.99] text-slate-950 font-semibold py-3.5 px-5 rounded-xl transition disabled:opacity-60 cursor-pointer shadow-lg"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
            <span className="text-sm sm:text-base">
              {submitting ? t.googleLoading : t.googleCta}
            </span>
          </button>

          {(errorMessage || hasAuthParamError) && (
            <p className="mt-3 text-xs sm:text-sm text-center font-medium text-red-400">
              {errorMessage ?? t.authError}
            </p>
          )}

          {/* Micro-rassurances sur une seule ligne */}
          <div className="mt-4 flex flex-nowrap items-center justify-center gap-x-3 sm:gap-x-4 text-[11px] sm:text-xs text-slate-400 whitespace-nowrap">
            <span className="inline-flex items-center gap-1">
              <span className="text-emerald-400">✓</span> {t.reassuranceFree}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="text-emerald-400">✓</span> {t.reassuranceAnon}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="text-emerald-400">✓</span> {t.reassuranceDelete}
            </span>
          </div>
        </div>

        {/* Aperçu visuel minimaliste du concept avec portraits abstraits */}
        <div className="w-full mt-8 bg-slate-900/50 border border-slate-800/80 rounded-2xl p-4">
          <div className="grid grid-cols-2 gap-2.5 relative">
            <div className="h-28 rounded-xl bg-gradient-to-br from-indigo-950/90 via-slate-900 to-slate-950 border border-slate-800 flex flex-col items-center justify-center gap-2">
              <div className="w-12 h-12 rounded-full bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center">
                <svg
                  className="w-7 h-7 text-indigo-300"
                  viewBox="0 0 32 32"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle cx="16" cy="11.5" r="5" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.75" />
                  <path
                    d="M7.5 25.5c1.6-4.2 4.8-6.5 8.5-6.5s6.9 2.3 8.5 6.5"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <span className="text-xs font-medium text-slate-200">{t.previewA}</span>
            </div>
            <div className="h-28 rounded-xl bg-gradient-to-br from-slate-950 via-slate-900 to-violet-950/85 border border-slate-800 flex flex-col items-center justify-center gap-2">
              <div className="w-12 h-12 rounded-full bg-violet-500/15 border border-violet-400/30 flex items-center justify-center">
                <svg
                  className="w-7 h-7 text-violet-300"
                  viewBox="0 0 32 32"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle cx="16" cy="11.5" r="5" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.75" />
                  <path
                    d="M7.5 25.5c1.6-4.2 4.8-6.5 8.5-6.5s6.9 2.3 8.5 6.5"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <span className="text-xs font-medium text-slate-200">{t.previewB}</span>
            </div>
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-slate-950 border border-indigo-500/80 flex items-center justify-center text-[10px] font-bold text-indigo-300 shadow">
              VS
            </div>
          </div>
          <p className="text-center text-[11px] text-slate-400 mt-2.5">{t.previewHint}</p>
        </div>

        {/* 3 piliers épurés */}
        <div className="w-full mt-8 space-y-3">
          {t.steps.map((step) => (
            <div
              key={step.num}
              className="flex items-start gap-3.5 bg-slate-900/40 border border-slate-800/70 rounded-xl p-4"
            >
              <span className="shrink-0 text-xs font-mono font-semibold text-indigo-400 bg-indigo-950/70 border border-indigo-900/70 px-2 py-1 rounded-lg">
                {step.num}
              </span>
              <div className="space-y-0.5">
                <h2 className="text-sm font-semibold text-white">{step.title}</h2>
                <p className="text-xs text-slate-400 leading-relaxed">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Pied de page rassurant + lien Règles */}
        <div className="mt-8 text-center space-y-2.5">
          <p className="text-xs text-slate-500 max-w-sm leading-relaxed">{t.privacyLine}</p>
          <Link
            href="/rules"
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300 transition"
          >
            <span>{t.learnMore}</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="flex-1 flex items-center justify-center text-slate-400 text-sm">
          ...
        </main>
      }
    >
      <GoogleLanding />
    </Suspense>
  );
}
