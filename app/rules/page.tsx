// PAGE REGLES : principe, algorithme Elo / Glicko-2 et confidentialite RGPD (FR/EN)
'use client';

import { useLanguage, translations } from '@/lib/i18n';

export default function RulesPage() {
  const { locale } = useLanguage();
  const t = translations[locale].rules;

  return (
    <div className="max-w-2xl mx-auto py-6 sm:py-10 px-4 text-slate-100 space-y-6 sm:space-y-8">
      <header className="text-center space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-white">{t.title}</h1>
        <p className="text-slate-400 text-sm">{t.subtitle}</p>
      </header>

      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
        <h2 className="text-lg sm:text-xl font-semibold text-indigo-400">{t.s1Title}</h2>
        <p className="text-sm font-semibold text-white">{t.s1Lead}</p>
        <p className="text-slate-300 leading-relaxed text-sm">{t.s1Body}</p>
        <div className="bg-indigo-950/50 border border-indigo-800/60 rounded-xl p-3.5 text-sm text-indigo-200">
          <strong className="text-white">{t.s1QuotaBold}</strong> {t.s1QuotaText}
        </div>
      </section>

      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold text-indigo-400">{t.s2Title}</h2>
          <p className="text-sm font-semibold text-white mt-2">{t.s2Lead}</p>
          <p className="text-slate-300 leading-relaxed text-sm mt-1">{t.s2Intro}</p>
        </div>

        <ul className="space-y-3 text-sm text-slate-300 leading-relaxed">
          {t.s2Items.map((item) => (
            <li key={item.bold}>
              <strong className="text-white">{item.bold}</strong> {item.text}
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold text-indigo-400">{t.s3Title}</h2>
          <p className="text-sm font-semibold text-emerald-300 mt-2">{t.s3Lead}</p>
        </div>

        <ul className="space-y-3 text-sm text-slate-300 leading-relaxed">
          {t.s3Items.map((item) => (
            <li key={item.bold}>
              <strong className="text-white">{item.bold}</strong> {item.text}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
