// MODALE D'APERCU & RECADRAGE DUEL : montre le rendu exact dans le rectangle de duel et permet d'ajuster face_x / face_y
'use client';

import { useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useLanguage } from '@/lib/i18n';

type Props = {
  photoId: string;
  photoUrl: string;
  pseudo: string | null;
  age: number | null;
  isPublic: boolean;
  initialX: number;
  initialY: number;
  onSaved: (next: { x: number; y: number }) => void;
  onClose: () => void;
};

export default function DuelPreviewModal({
  photoId,
  photoUrl,
  pseudo,
  age,
  isPublic,
  initialX,
  initialY,
  onSaved,
  onClose,
}: Props) {
  const { locale } = useLanguage();
  const isFr = locale === 'fr';

  const [x, setX] = useState(initialX);
  const [y, setY] = useState(initialY);
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    startX: number;
    startY: number;
  } | null>(null);

  const clamp = (val: number) => Math.min(100, Math.max(0, Math.round(val)));

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startX: x,
      startY: y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start) return;
    const rect = e.currentTarget.getBoundingClientRect();
    // Glisser vers le bas affiche le haut de la photo (y diminue), sensation directe et naturelle
    const dxPct = ((e.clientX - start.pointerX) / Math.max(1, rect.width)) * 100;
    const dyPct = ((e.clientY - start.pointerY) / Math.max(1, rect.height)) * 100;
    setX(clamp(start.startX - dxPct));
    setY(clamp(start.startY - dyPct));
  };

  const handlePointerUp = () => {
    setDragging(false);
    dragStartRef.current = null;
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setError(null);

    const { error: updateError } = await supabase
      .from('photos')
      .update({ face_x: x, face_y: y })
      .eq('id', photoId);

    setSaving(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    onSaved({ x, y });
  };

  const displayName =
    isPublic && pseudo
      ? `${pseudo}${age ? `, ${age} ${isFr ? 'ans' : 'y/o'}` : ''}`
      : isFr
      ? 'Anonyme'
      : 'Anonymous';

  return (
    <div
      onClick={() => !saving && onClose()}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="surface-solid rounded-2xl p-5 w-full max-w-sm shadow-2xl space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold theme-heading">
              {isFr ? 'Aperçu en duel' : 'Duel preview'}
            </h2>
            <p className="text-xs theme-muted mt-0.5">
              {isFr
                ? 'Glisse la photo ou utilise les curseurs pour recadrer ton visage.'
                : 'Drag the photo or use the sliders to frame your face.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
            className="theme-muted hover:opacity-100 text-xl leading-none px-2 py-1 cursor-pointer"
          >
            &times;
          </button>
        </div>

        {/* Rectangle exact du mode Duel sur smartphone */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{ touchAction: 'none' }}
          className={`relative w-full h-64 rounded-2xl overflow-hidden border-2 theme-duel-border select-none ${
            dragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <img
            src={photoUrl}
            alt={isFr ? 'Aperçu duel' : 'Duel preview'}
            draggable={false}
            style={{ objectPosition: `${x}% ${y}%` }}
            className="w-full h-full object-cover pointer-events-none select-none"
          />

          {/* Repères discrets pendant le glissement */}
          {dragging && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <div className="absolute inset-x-0 top-1/3 border-t border-white/25" />
              <div className="absolute inset-x-0 top-2/3 border-t border-white/25" />
              <div className="absolute inset-y-0 left-1/3 border-l border-white/25" />
              <div className="absolute inset-y-0 left-2/3 border-l border-white/25" />
            </div>
          )}

          {/* Boutons décoratifs pour montrer le rendu réel en duel */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-2.5 right-2.5 flex items-center gap-1.5 opacity-75"
          >
            <span className="w-7 h-7 flex items-center justify-center bg-black/55 text-white text-[11px] rounded-full">
              🔍
            </span>
            <span className="w-7 h-7 flex items-center justify-center bg-black/55 text-white text-[11px] rounded-full">
              🚩
            </span>
          </div>

          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/75 via-black/30 to-transparent pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 px-3.5 py-2.5 pointer-events-none">
            <p className="text-base font-semibold text-white drop-shadow truncate">{displayName}</p>
          </div>
        </div>

        {/* Curseurs fins Hauteur / Horizontal */}
        <div className="space-y-2.5 pt-1">
          <label className="block space-y-1">
            <div className="flex justify-between text-[11px] theme-muted">
              <span>{isFr ? 'Hauteur (haut / bas)' : 'Vertical position'}</span>
              <span className="font-mono theme-body">{y}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={y}
              onChange={(e) => setY(Number(e.target.value))}
              className="w-full accent-current theme-accent-text cursor-pointer"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-[11px] theme-muted">
              <span>{isFr ? 'Horizontal (gauche / droite)' : 'Horizontal position'}</span>
              <span className="font-mono theme-body">{x}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={x}
              onChange={(e) => setX(Number(e.target.value))}
              className="w-full accent-current theme-accent-text cursor-pointer"
            />
          </label>
        </div>

        {error && <p className="text-xs text-center text-red-500">{error}</p>}

        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              setX(initialX);
              setY(initialY);
            }}
            disabled={saving || (x === initialX && y === initialY)}
            className="px-3 py-2.5 theme-btn-secondary text-xs font-medium rounded-xl disabled:opacity-45 transition cursor-pointer"
          >
            {isFr ? 'Réinitialiser' : 'Reset'}
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex-1 py-2.5 btn-accent text-sm font-semibold rounded-xl disabled:opacity-50 transition cursor-pointer"
          >
            {saving
              ? isFr
                ? 'Enregistrement...'
                : 'Saving...'
              : isFr
              ? 'Enregistrer le cadrage'
              : 'Save framing'}
          </button>
        </div>
      </div>
    </div>
  );
}
