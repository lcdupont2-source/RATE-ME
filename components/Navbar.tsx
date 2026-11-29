'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import type { User } from '@supabase/supabase-js';

export default function Navbar() {
  const router = useRouter();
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
    <nav className="flex items-center justify-between px-6 py-4 bg-slate-900 border-b border-slate-800">
      <Link href="/" className="text-xl font-bold text-indigo-400 hover:text-indigo-300 transition">
        RateMe
      </Link>
      <div className="flex items-center gap-5">
        <Link href="/vote" className="text-slate-300 hover:text-white text-sm font-medium transition">
          Duels
        </Link>
        <Link href="/profile" className="text-slate-300 hover:text-white text-sm font-medium transition">
          Profil
        </Link>
        <Link href="/rules" className="text-slate-300 hover:text-white text-sm font-medium transition">
          Règles
        </Link>
        {user ? (
          <button
            type="button"
            onClick={handleLogout}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-lg text-sm font-medium transition cursor-pointer"
          >
            Déconnexion
          </button>
        ) : (
          <Link
            href="/"
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-500 transition"
          >
            Connexion
          </Link>
        )}
      </div>
    </nav>
  );
}
