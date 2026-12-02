// MODALE DE PARTAGE PnL : aperçu en direct, choix avec/sans photo, téléchargement PNG et partage natif
'use client';

import { useEffect, useState } from 'react';
import { generateShareCardBlob } from '@/lib/shareCard';
import { useLanguage, translations } from '@/lib/i18n';

type Props = {
  photoId: string;
  photoUrl: string | null;
  pseudo: string | null;
  isPublic: boolean;
  rating: number;
  rd: number;
  duelsCount: number;
  winsCount: number;
  percentile: number;
  onClose: () => void;
};

export default function ShareCardModal({
  photoId,
  photoUrl,
  pseudo,
  isPublic,
  rating,
  rd,
  duelsCount,
  winsCount,
  percentile,
  onClose,
}: Props) {
  const { locale } = useLanguage();
  const t = translations[locale].share;

  const [includePhoto, setIncludePhoto] = useState(Boolean(photoUrl));
  const [includePseudo, setIncludePseudo] = useState(Boolean(isPublic && pseudo));
  const [cardBlob, setCardBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [generating, setGenerating] = useState(true);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://rate-me-nine.vercel.app';
  const siteHost =
    typeof window !== 'undefined' ? window.location.host : 'rate-me-nine.vercel.app';
  const verifyUrl = `${origin}/v/${photoId}`;
  const topPct = Math.max(1, 100 - Math.round(percentile));

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;

    const build = async () => {
      setGenerating(true);
      try {
        const blob = await generateShareCardBlob({
          photoId,
          photoUrl,
          pseudo,
          rating,
          rd,
          duelsCount,
          winsCount,
          percentile,
          includePhoto,
          includePseudo,
          verifyUrl,
          siteHost,
          locale,
        });
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setCardBlob(blob);
        setPreviewUrl(objectUrl);
      } catch (err) {
        console.error(err);
      } finally {
        if (!cancelled) setGenerating(false);
      }
    };

    build();

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [
    photoId,
    photoUrl,
    pseudo,
    rating,
    rd,
    duelsCount,
    winsCount,
    percentile,
    includePhoto,
    includePseudo,
    verifyUrl,
    siteHost,
    locale,
  ]);

  const handleDownload = () => {
    if (!previewUrl) return;
    const link = document.createElement('a');
    link.href = previewUrl;
    link.download = `rateme-top-${topPct}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setStatusNote(t.downloaded);
  };

  const handleNativeShare = async () => {
    if (!cardBlob) return;
    const file = new File([cardBlob], `rateme-top-${topPct}.png`, { type: 'image/png' });

    if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({
          title: `RateMe — Top ${topPct}%`,
          text: t.shareText(topPct, Math.round(percentile)),
          files: [file],
        });
        return;
      } catch {
        // Utilisateur a annulé ou partage natif indisponible -> on reste discret
        return;
      }
    }

    handleDownload();
  };

  const handleCopyVerifyLink = async () => {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setStatusNote(t.linkCopied);
    } catch {
      setStatusNote(verifyUrl);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-slate-900 border border-slate-800 text-slate-100 rounded-2xl p-5 w-full max-w-md shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white">{t.modalTitle}</h2>
            <p className="text-xs text-slate-400 mt-0.5">{t.modalSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-slate-400 hover:text-white text-xl leading-none px-2 py-1 cursor-pointer"
          >
            &times;
          </button>
        </div>

        {/* Aperçu en direct de la carte PnL */}
        <div className="relative w-full aspect-[4/5] rounded-xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="RateMe Share Card"
              className={`w-full h-full object-contain transition-opacity duration-200 ${
                generating ? 'opacity-60' : 'opacity-100'
              }`}
            />
          ) : (
            <span className="text-xs text-slate-400">{t.generating}</span>
          )}
        </div>

        {/* Options rapides Avec/Sans photo & Pseudo */}
        <div className="grid grid-cols-2 gap-2">
          {photoUrl && (
            <button
              type="button"
              onClick={() => setIncludePhoto((v) => !v)}
              className={`py-2 px-3 rounded-xl border text-xs font-medium transition cursor-pointer ${
                includePhoto
                  ? 'bg-indigo-600/20 border-indigo-500 text-indigo-200'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {includePhoto ? `✓ ${t.withPhoto}` : t.withoutPhoto}
            </button>
          )}

          {pseudo && (
            <button
              type="button"
              onClick={() => setIncludePseudo((v) => !v)}
              className={`py-2 px-3 rounded-xl border text-xs font-medium transition cursor-pointer ${
                includePseudo
                  ? 'bg-indigo-600/20 border-indigo-500 text-indigo-200'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {includePseudo ? `✓ ${t.withPseudo}` : t.anonymousCard}
            </button>
          )}
        </div>

        {/* Boutons Partager / Télécharger */}
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={handleNativeShare}
            disabled={generating || !cardBlob}
            className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl transition disabled:opacity-50 cursor-pointer"
          >
            {t.shareBtn}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={generating || !previewUrl}
            className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-sm font-semibold rounded-xl transition disabled:opacity-50 cursor-pointer"
          >
            {t.downloadBtn}
          </button>
        </div>

        <button
          type="button"
          onClick={handleCopyVerifyLink}
          className="w-full py-2 text-xs text-slate-400 hover:text-indigo-300 transition cursor-pointer"
        >
          🔗 {t.copyVerifyLink}
        </button>

        {statusNote && (
          <p className="text-center text-xs text-emerald-300">{statusNote}</p>
        )}
      </div>
    </div>
  );
}
