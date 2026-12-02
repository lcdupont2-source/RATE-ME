'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useLanguage, translations } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import type { User } from '@supabase/supabase-js';

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { locale, setLocale } = useLanguage();
  const { theme, setTheme } = useTheme();
  const t = translations[locale].nav;
  const [user, setUser] = useState<User | null>(null);

  const navItems = [
    { href: '/vote', label: t.duels, icon: '⚡' },
    { href: '/profile', label: t.profile, icon: '👤' },
    { href: '/rules', label: t.rules, icon: '💡' },
  ];

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.replace('/');
    router.refresh();
  };

  return (
    <>
      {/* En-tête compact (mobile & desktop) */}
      <nav className="sticky top-0 z-30 h-12 sm:h-14 flex items-center justify-between px-4 sm:px-6 theme-nav backdrop-blur-md">
        <Link
          href={user ? '/vote' : '/'}
          className="text-lg sm:text-xl font-bold theme-heading tracking-tight flex items-center gap-1.5"
        >
          <span className="inline-block w-2 h-2 rounded-full theme-dot" />
          <span>RateMe</span>
        </Link>

        {/* Liens desktop uniquement */}
        <div className="hidden sm:flex items-center gap-6">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm font-medium transition ${
                  active ? 'theme-heading' : 'theme-muted hover:opacity-100 opacity-80'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {/* Switch sobre Nuit / Jour (placé juste à côté de FR / EN) */}
          <div
            role="group"
            aria-label={locale === 'fr' ? 'Mode nuit ou jour' : 'Dark or light mode'}
            className="inline-flex items-center rounded-lg theme-pill-group p-0.5"
          >
            <button
              type="button"
              onClick={() => setTheme('dark')}
              aria-pressed={theme === 'dark'}
              aria-label={locale === 'fr' ? 'Mode nuit' : 'Dark mode'}
              title={locale === 'fr' ? 'Mode nuit' : 'Dark mode'}
              className={`w-7 h-6 flex items-center justify-center rounded-md transition cursor-pointer ${
                theme === 'dark' ? 'theme-pill-active shadow-xs' : 'theme-muted hover:opacity-100'
              }`}
            >
              <svg
                className="w-3.5 h-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => setTheme('light')}
              aria-pressed={theme === 'light'}
              aria-label={locale === 'fr' ? 'Mode jour' : 'Light mode'}
              title={locale === 'fr' ? 'Mode jour' : 'Light mode'}
              className={`w-7 h-6 flex items-center justify-center rounded-md transition cursor-pointer ${
                theme === 'light' ? 'theme-pill-active shadow-xs' : 'theme-muted hover:opacity-100'
              }`}
            >
              <svg
                className="w-3.5 h-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2" />
                <path d="M12 20v2" />
                <path d="m4.93 4.93 1.41 1.41" />
                <path d="m17.66 17.66 1.41 1.41" />
                <path d="M2 12h2" />
                <path d="M20 12h2" />
                <path d="m6.34 17.66-1.41 1.41" />
                <path d="m19.07 4.93-1.41 1.41" />
              </svg>
            </button>
          </div>

          {/* Sélecteur de langue FR / EN uniquement sur la page d'accueil / inscription */}
          {pathname === '/' && (
            <div
              role="group"
              aria-label="Language switcher"
              className="inline-flex items-center rounded-lg theme-pill-group p-0.5 text-[11px] font-semibold"
            >
              <button
                type="button"
                onClick={() => setLocale('fr')}
                className={`px-2 py-1 rounded-md transition cursor-pointer ${
                  locale === 'fr' ? 'theme-pill-active shadow-xs' : 'theme-muted hover:opacity-100'
                }`}
              >
                FR
              </button>
              <button
                type="button"
                onClick={() => setLocale('en')}
                className={`px-2 py-1 rounded-md transition cursor-pointer ${
                  locale === 'en' ? 'theme-pill-active shadow-xs' : 'theme-muted hover:opacity-100'
                }`}
              >
                EN
              </button>
            </div>
          )}

          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 sm:px-3.5 sm:py-1.5 theme-btn-secondary rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer"
            >
              {t.signOut}
            </button>
          ) : (
            pathname !== '/' && (
              <Link
                href="/"
                className="px-3 py-1.5 sm:px-3.5 sm:py-1.5 btn-accent rounded-lg text-xs sm:text-sm font-medium transition"
              >
                {t.signIn}
              </Link>
            )
          )}
        </div>
      </nav>

      {/* Barre d'onglets fixe en bas sur smartphone */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-40 theme-bottom-nav backdrop-blur-md pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-3 h-15">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 text-xs font-medium transition ${
                  active ? 'theme-accent-text font-semibold' : 'theme-muted'
                }`}
              >
                <span className="text-base leading-none">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </>
  );
}
