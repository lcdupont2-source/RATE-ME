'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import type { User } from '@supabase/supabase-js';

const NAV_ITEMS = [
  { href: '/vote', label: 'Duels', icon: '⚡' },
  { href: '/profile', label: 'Profil', icon: '👤' },
  { href: '/rules', label: 'Règles', icon: '💡' },
];

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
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
      <nav className="sticky top-0 z-30 h-12 sm:h-14 flex items-center justify-between px-4 sm:px-6 bg-slate-900/95 backdrop-blur border-b border-slate-800">
        <Link
          href={user ? '/vote' : '/'}
          className="text-lg sm:text-xl font-bold text-indigo-400 hover:text-indigo-300 transition tracking-tight"
        >
          RateMe
        </Link>

        {/* Liens desktop uniquement */}
        <div className="hidden sm:flex items-center gap-6">
          {NAV_ITEMS.map((item) => {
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

        <div className="flex items-center">
          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 sm:px-4 sm:py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer"
            >
              Déconnexion
            </button>
          ) : (
            <Link
              href="/"
              className="px-3 py-1.5 sm:px-4 sm:py-2 bg-indigo-600 text-white rounded-lg text-xs sm:text-sm font-medium hover:bg-indigo-500 transition"
            >
              Connexion
            </Link>
          )}
        </div>
      </nav>

      {/* Barre d'onglets fixe en bas sur smartphone */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-slate-900/95 backdrop-blur border-t border-slate-800 pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-3 h-15">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 text-xs font-medium transition ${
                  active ? 'text-indigo-400' : 'text-slate-400 active:text-white'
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
