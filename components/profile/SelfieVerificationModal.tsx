// MODALE DE VERIFICATION SELFIE EN DIRECT (caméra frontale obligatoire, 0 stockage serveur)
'use client';

import { useEffect, useRef, useState } from 'react';
import {
  FACE_DISTANCE_THRESHOLD,
  preloadFaceModels,
  verifyProfileWithLiveSelfie,
} from '@/lib/faceVerification';
import { useLanguage, translations } from '@/lib/i18n';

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
  const { locale } = useLanguage();
  const t = translations[locale].selfie;

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [stage, setStage] = useState<Stage>('loading_models');
  const [feedback, setFeedback] = useState<string>(t.loadingModels);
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
          throw new Error(t.noCameraSupport);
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
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        setStage('ready');
        setFeedback(t.readyFeedback);
      } catch (err) {
        if (cancelled) return;
        stopCamera();
        const message = err instanceof Error ? err.message : t.cameraUnavailable;
        setStage('camera_error');
        setFeedback(
          message.includes('Permission') || message.includes('NotAllowed')
            ? t.cameraDenied
            : message
        );
      }
    };

    init();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [t.cameraDenied, t.cameraUnavailable, t.noCameraSupport, t.readyFeedback]);

  const handleCaptureAndVerify = async () => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || stage === 'verifying') return;

    setStage('verifying');
    setLastDistance(null);
    setFeedback(t.analyzing);

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      setStage('failed');
      setFeedback(t.captureFail);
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
        setFeedback(t.mismatch(result.distance.toFixed(2), FACE_DISTANCE_THRESHOLD));
      }
    } catch (err) {
      setStage('failed');
      setFeedback(err instanceof Error ? err.message : t.captureFail);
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
            <h2 className="text-lg font-bold text-white">{t.title}</h2>
            <p className="text-xs text-slate-400 mt-0.5">{t.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className="text-slate-400 hover:text-white text-xl leading-none px-2 py-1 cursor-pointer"
          >
            &times;
          </button>
        </div>

        {isReplacing && (
          <div className="bg-amber-950/50 border border-amber-800/70 text-amber-200 text-xs rounded-lg p-3">
            {t.replacingWarn}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-400 text-center">{t.photoToPublish}</p>
            <div className="aspect-square rounded-xl overflow-hidden bg-slate-950 border border-slate-800">
              <img
                src={candidatePreviewUrl}
                alt={t.photoToPublish}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-400 text-center">{t.liveCamera}</p>
            <div className="aspect-square rounded-xl overflow-hidden bg-slate-950 border border-slate-800 relative flex items-center justify-center">
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full h-full object-cover scale-x-[-1]"
              />
              {stage === 'loading_models' && (
                <div className="absolute inset-0 bg-slate-950/80 flex items-center justify-center p-3 text-center">
                  <span className="text-xs text-slate-300">{t.initOverlay}</span>
                </div>
              )}
              {stage === 'camera_error' && (
                <div className="absolute inset-0 bg-slate-950/90 flex items-center justify-center p-3 text-center">
                  <span className="text-xs text-red-400">{t.cameraUnavailable}</span>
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
            <p className="mt-1 text-slate-400">{t.tip}</p>
          )}
        </div>

        <div className="bg-emerald-950/30 border border-emerald-900/60 rounded-lg p-3 text-xs text-emerald-300/90">
          🔒 <strong>{t.gdprTitle}</strong> {t.gdprBody}
        </div>

        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={handleClose}
            className="flex-1 py-2.5 border border-slate-700 rounded-xl text-sm text-slate-300 hover:bg-slate-800 transition cursor-pointer"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            onClick={handleCaptureAndVerify}
            disabled={stage === 'loading_models' || stage === 'verifying' || stage === 'camera_error'}
            className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl transition disabled:opacity-50 cursor-pointer"
          >
            {stage === 'verifying'
              ? t.verifyingBtn
              : stage === 'failed'
              ? t.retryBtn
              : t.verifyBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
