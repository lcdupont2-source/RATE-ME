// PAGE D'ACCUEIL : présentation épurée, bilingue (FR/EN) et Google Sign-In natif (signInWithIdToken)
'use client';

import { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useLanguage, translations } from '@/lib/i18n';

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
            nonce?: string;
            use_fedcm_for_prompt?: boolean;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              type?: 'standard' | 'icon';
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
              shape?: 'rectangular' | 'pill' | 'circle' | 'square';
              logo_alignment?: 'left' | 'center';
              width?: number;
              locale?: string;
            }
          ) => void;
        };
      };
    };
  }
}

async function createNoncePair(): Promise<{ rawNonce: string; hashedNonce: string }> {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const rawNonce = btoa(String.fromCharCode(...bytes));
  const encoded = new TextEncoder().encode(rawNonce);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
  const hashedNonce = Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return { rawNonce, hashedNonce };
}

function GoogleLanding() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { locale } = useLanguage();
  const t = translations[locale].home;

  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [gsiReady, setGsiReady] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const gsiButtonRef = useRef<HTMLDivElement>(null);
  const rawNonceRef = useRef<string>('');

  const hasAuthParamError = searchParams.get('error') === 'auth';

  const getNextPath = useCallback(() => {
    const nextParam = searchParams.get('next');
    return nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//')
      ? nextParam
      : '/profile';
  }, [searchParams]);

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
      if (session) router.replace(getNextPath());
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [router, getNextPath]);

  // Initialise et affiche le bouton officiel Google Identity Services (aucune redirection supabase.co)
  useEffect(() => {
    if (checking || !GOOGLE_CLIENT_ID || !gsiReady || !gsiButtonRef.current) return;
    if (!window.google?.accounts?.id) return;

    let cancelled = false;

    const initGoogleButton = async () => {
      const { rawNonce, hashedNonce } = await createNoncePair();
      if (cancelled || !gsiButtonRef.current || !window.google?.accounts?.id) return;

      rawNonceRef.current = rawNonce;

      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        nonce: hashedNonce,
        use_fedcm_for_prompt: true,
        callback: async (response: { credential: string }) => {
          setSubmitting(true);
          setErrorMessage(null);

          const { error } = await supabase.auth.signInWithIdToken({
            provider: 'google',
            token: response.credential,
            nonce: rawNonceRef.current,
          });

          if (error) {
            setErrorMessage(`${t.googleErrorPrefix} ${error.message}`);
            setSubmitting(false);
            return;
          }

          router.replace(getNextPath());
          router.refresh();
        },
      });

      const container = gsiButtonRef.current;
      container.innerHTML = '';
      const width = Math.min(400, Math.max(240, container.offsetWidth || 320));

      window.google.accounts.id.renderButton(container, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'pill',
        logo_alignment: 'left',
        width,
        locale,
      });
    };

    initGoogleButton();

    return () => {
      cancelled = true;
    };
  }, [checking, gsiReady, locale, router, getNextPath, t.googleErrorPrefix]);

  // Fallback OAuth classique si NEXT_PUBLIC_GOOGLE_CLIENT_ID n'est pas encore renseigné
  const handleFallbackGoogleSignIn = async () => {
    if (submitting) return;
    setSubmitting(true);
    setErrorMessage(null);

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(getNextPath())}`,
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
      {GOOGLE_CLIENT_ID && (
        <Script
          src="https://accounts.google.com/gsi/client"
          strategy="afterInteractive"
          onLoad={() => setGsiReady(true)}
          onReady={() => setGsiReady(true)}
        />
      )}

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
          {GOOGLE_CLIENT_ID ? (
            <div className="w-full flex flex-col items-center">
              <div
                ref={gsiButtonRef}
                className="w-full min-h-[44px] flex items-center justify-center"
              />
              {submitting && (
                <p className="mt-2.5 text-xs text-indigo-300">{t.googleLoading}</p>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={handleFallbackGoogleSignIn}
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
          )}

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
