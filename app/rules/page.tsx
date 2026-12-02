// PAGE REGLES : principe, algorithme Elo / Glicko-2 et confidentialite RGPD (FR/EN)
'use client';

import Link from 'next/link';
import { useLanguage, translations } from '@/lib/i18n';

export default function RulesPage() {
  const { locale } = useLanguage();
  const t = translations[locale].rules;

  return (
    <div className="max-w-2xl mx-auto py-6 sm:py-10 px-4 space-y-6 sm:space-y-8">
      <header className="text-center space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold theme-heading">{t.title}</h1>
        <p className="theme-muted text-sm">{t.subtitle}</p>
      </header>

      <section className="surface-card rounded-2xl p-6 space-y-3">
        <h2 className="text-lg sm:text-xl font-semibold theme-accent-text">{t.s1Title}</h2>
        <p className="text-sm font-semibold theme-heading">{t.s1Lead}</p>
        <p className="theme-body leading-relaxed text-sm">{t.s1Body}</p>
        <div className="theme-callout rounded-xl p-3.5 text-sm">
          <strong className="theme-heading">{t.s1QuotaBold}</strong> {t.s1QuotaText}
        </div>
      </section>

      <section className="surface-card rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold theme-accent-text">{t.s2Title}</h2>
          <p className="text-sm font-semibold theme-heading mt-2">{t.s2Lead}</p>
          <p className="theme-body leading-relaxed text-sm mt-1">{t.s2Intro}</p>
        </div>

        <ul className="space-y-3 text-sm theme-body leading-relaxed">
          {t.s2Items.map((item) => (
            <li key={item.bold}>
              <strong className="theme-heading">{item.bold}</strong> {item.text}
            </li>
          ))}
        </ul>
      </section>

      <section className="surface-card rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold theme-accent-text">{t.s3Title}</h2>
          <p className="text-sm font-semibold theme-accent-soft mt-2">{t.s3Lead}</p>
        </div>

        <ul className="space-y-3 text-sm theme-body leading-relaxed">
          {t.s3Items.map((item) => (
            <li key={item.bold}>
              <strong className="theme-heading">{item.bold}</strong> {item.text}
            </li>
          ))}
        </ul>
      </section>

      <footer className="pt-1 pb-4 text-center">
        <Link
          href="/terms"
          className="text-xs theme-subtle hover:opacity-100 underline underline-offset-2 transition"
        >
          {t.termsLink}
        </Link>
      </footer>
    </div>
  );
}
