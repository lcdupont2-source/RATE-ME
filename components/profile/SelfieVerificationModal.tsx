// MODALE DE VERIFICATION SELFIE EN DIRECT (caméra frontale obligatoire, 0 stockage serveur)
'use client';

import { useEffect, useRef, useState } from 'react';
import {
  FACE_DISTANCE_THRESHOLD,
  preloadFaceModels,
  verifyProfileWithLiveSelfie,
} from '@/lib/faceVerification';

type Props = {
  candidateBlob: Blob;
  candidatePreviewUrl: string;
  isReplacing: boolean;
  onVerified: () => void;
  onCancel: () => void;
};

type Stage = 'loading_models' | 'ready' | 'verifying' | 'failed' | 'camera_error';

export default function SelfieVerificationModal({
  candidateBlob,
  candidatePreviewUrl,
  isReplacing,
  onVerified,
  onCancel,
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [stage, setStage] = useState<Stage>('loading_models');
  const [feedback, setFeedback] = useState<string>('Chargement de la vérification faciale locale...');
  const [lastDistance, setLastDistance] = useState<number | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error(
            "Ton navigateur ne permet pas l'accès à la caméra en direct. Utilise un navigateur récent en HTTPS ou localhost."
          );
        }

        const [stream] = await Promise.all([
          navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: 'user' },
              width: { ideal: 640 },
              height: { ideal: 640 },
            },
            audio: false,
          }),
          preloadFaceModels(),
        ]);

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        setStage('ready');
        setFeedback('Place ton visage bien au centre et clique sur « Vérifier mon identité ».');
      } catch (err) {
        if (cancelled) return;
        stopCamera();
        const message =
          err instanceof Error
            ? err.message
            : "Impossible d'accéder à la caméra frontale.";
        setStage('camera_error');
        setFeedback(
          message.includes('Permission') || message.includes('NotAllowed')
            ? "Accès à la caméra refusé. Autorise la caméra dans ton navigateur pour vérifier ta photo."
            : message
        );
      }
    };

    init();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, []);

  const handleCaptureAndVerify = async () => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || stage === 'verifying') return;

    setStage('verifying');
    setLastDistance(null);
    setFeedback('Analyse faciale en cours dans ton navigateur...');

    // Capture instantanée sur un canvas temporaire en mémoire (jamais envoyé au serveur)
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      setStage('failed');
      setFeedback('Impossible de capturer une image de la caméra.');
      return;
    }

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    try {
      const result = await verifyProfileWithLiveSelfie(candidateBlob, canvas);
      setLastDistance(result.distance);

      if (result.matched) {
        stopCamera();
        onVerified();
      } else {
        setStage('failed');
        setFeedback(
          `Les deux visages ne correspondent pas assez (distance ${result.distance.toFixed(2)}, seuil < ${FACE_DISTANCE_THRESHOLD}). Essaie avec un meilleur éclairage ou une autre photo.`
        );
      }
    } catch (err) {
      setStage('failed');
      setFeedback(
        err instanceof Error ? err.message : 'Échec de la vérification faciale. Réessaie.'
      );
    }
  };

  const handleClose = () => {
    stopCamera();
    onCancel();
  };

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-slate-900 border border-slate-800 text-slate-100 rounded-2xl p-6 w-full max-w-lg shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white">Vérification faciale en direct</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Prouve qu&apos;il s&apos;agit bien de toi avant de publier ta photo aux duels.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Fermer"
            className="text-slate-400 hover:text-white text-xl leading-none px-2 py-1 cursor-pointer"
          >
            &times;
          </button>
        </div>

        {isReplacing && (
          <div className="bg-amber-950/50 border border-amber-800/70 text-amber-200 text-xs rounded-lg p-3">
            ⚠️ Remplacer ta photo réinitialisera ton score Glicko-2 et ton historique de duels à zéro.
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-400 text-center">Photo à publier</p>
            <div className="aspect-square rounded-xl overflow-hidden bg-slate-950 border border-slate-800">
              <img
                src={candidatePreviewUrl}
                alt="Aperçu de la photo choisie"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-400 text-center">Caméra en direct</p>
            <div className="aspect-square rounded-xl overflow-hidden bg-slate-950 border border-slate-800 relative flex items-center justify-center">
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full h-full object-cover scale-x-[-1]"
              />
              {stage === 'loading_models' && (
                <div className="absolute inset-0 bg-slate-950/80 flex items-center justify-center p-3 text-center">
                  <span className="text-xs text-slate-300">Initialisation IA &amp; caméra...</span>
                </div>
              )}
              {stage === 'camera_error' && (
                <div className="absolute inset-0 bg-slate-950/90 flex items-center justify-center p-3 text-center">
                  <span className="text-xs text-red-400">Caméra indisponible</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div
          className={`text-xs rounded-lg p-3 border ${
            stage === 'failed' || stage === 'camera_error'
              ? 'bg-red-950/40 border-red-800/70 text-red-300'
              : 'bg-slate-950 border-slate-800 text-slate-300'
          }`}
        >
          <p>{feedback}</p>
          {lastDistance !== null && stage === 'failed' && (
            <p className="mt-1 text-slate-400">
              Astuce : enlève tes lunettes de soleil, regarde face caméra et évite le contre-jour.
            </p>
          )}
        </div>

        <div className="bg-emerald-950/30 border border-emerald-900/60 rounded-lg p-3 text-xs text-emerald-300/90">
          🔒 <strong>RGPD &amp; Vie privée :</strong> le selfie en direct est comparé localement dans
          ton navigateur puis immédiatement supprimé de la mémoire. Aucun selfie n&apos;est jamais
          envoyé ni stocké sur nos serveurs.
        </div>

        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={handleClose}
            className="flex-1 py-2.5 border border-slate-700 rounded-xl text-sm text-slate-300 hover:bg-slate-800 transition cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleCaptureAndVerify}
            disabled={stage === 'loading_models' || stage === 'verifying' || stage === 'camera_error'}
            className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl transition disabled:opacity-50 cursor-pointer"
          >
            {stage === 'verifying'
              ? 'Analyse en cours...'
              : stage === 'failed'
              ? 'Réessayer le selfie'
              : 'Vérifier mon identité'}
          </button>
        </div>
      </div>
    </div>
  );
}
