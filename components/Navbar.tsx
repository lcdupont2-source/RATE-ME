'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useLanguage, translations } from '@/lib/i18n';
import type { User } from '@supabase/supabase-js';

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { locale, setLocale } = useLanguage();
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
      <nav className="sticky top-0 z-30 h-12 sm:h-14 flex items-center justify-between px-4 sm:px-6 bg-black/80 backdrop-blur-md border-b border-[#4743bf]/25">
        <Link
          href={user ? '/vote' : '/'}
          className="text-lg sm:text-xl font-bold text-white tracking-tight flex items-center gap-1.5"
        >
          <span className="inline-block w-2 h-2 rounded-full bg-[#4743bf] shadow-[0_0_10px_#4743bf]" />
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
                  active ? 'text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {/* Sélecteur de langue FR / EN uniquement sur la page d'accueil / inscription */}
          {pathname === '/' && (
            <div
              role="group"
              aria-label="Language switcher"
              className="inline-flex items-center rounded-lg bg-black border border-[#4743bf]/30 p-0.5 text-[11px] font-semibold"
            >
              <button
                type="button"
                onClick={() => setLocale('fr')}
                className={`px-2 py-1 rounded-md transition cursor-pointer ${
                  locale === 'fr'
                    ? 'bg-[#100c88] text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                FR
              </button>
              <button
                type="button"
                onClick={() => setLocale('en')}
                className={`px-2 py-1 rounded-md transition cursor-pointer ${
                  locale === 'en'
                    ? 'bg-[#100c88] text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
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
              className="px-3 py-1.5 sm:px-3.5 sm:py-1.5 bg-black hover:bg-[#100c88]/30 text-slate-200 border border-[#4743bf]/35 rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer"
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
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-black/90 backdrop-blur-md border-t border-[#4743bf]/25 pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-3 h-15">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 text-xs font-medium transition ${
                  active ? 'text-[#837ffb]' : 'text-slate-400 active:text-white'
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
