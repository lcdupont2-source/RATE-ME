// VERIFICATION FACIALE 100 % NAVIGATEUR (@vladmandic/face-api) — 0 € API, RGPD strict
// Optimisée pour smartphones d'entrée/moyenne gamme : TinyFaceDetector (193 Ko) en priorité,
// SSD MobileNet (5,6 Mo) chargé uniquement en secours si besoin, et secours CPU pour GPU Mali.
export const FACE_DISTANCE_THRESHOLD = 0.58;
const MODELS_URL = '/models';

type FaceApiModule = typeof import('@vladmandic/face-api');

type TfRuntime = {
  getBackend?: () => string;
  setBackend?: (backend: string) => Promise<boolean>;
  ready?: () => Promise<void>;
};

let faceApiInstance: FaceApiModule | null = null;
let coreModelsPromise: Promise<FaceApiModule> | null = null;
let ssdLoadPromise: Promise<void> | null = null;

async function getFaceApi(): Promise<FaceApiModule> {
  if (typeof window === 'undefined') {
    throw new Error('La vérification faciale fonctionne uniquement dans le navigateur.');
  }

  if (faceApiInstance) return faceApiInstance;

  if (!coreModelsPromise) {
    coreModelsPromise = (async () => {
      const faceapi = await import('@vladmandic/face-api');
      // Charge uniquement les modèles légers (~6,9 Mo au lieu de 12,6 Mo) :
      // TinyFaceDetector (193 Ko) + Landmarks 68 (356 Ko) + Recognition (6,4 Mo)
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODELS_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODELS_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODELS_URL),
      ]);
      faceApiInstance = faceapi;
      return faceapi;
    })().catch((err) => {
      coreModelsPromise = null;
      throw err;
    });
  }

  return coreModelsPromise;
}

async function ensureSsdLoaded(faceapi: FaceApiModule): Promise<void> {
  if (faceapi.nets.ssdMobilenetv1.isLoaded) return;
  if (!ssdLoadPromise) {
    ssdLoadPromise = faceapi.nets.ssdMobilenetv1.loadFromUri(MODELS_URL).catch((err) => {
      ssdLoadPromise = null;
      throw err;
    });
  }
  await ssdLoadPromise;
}

export async function preloadFaceModels(): Promise<void> {
  await getFaceApi();
}

/**
 * Décode le Blob image sur un vrai <canvas> (max 512 px) afin d'éviter les bugs
 * d'HTMLImageElement détaché / ObjectURL révoqué sur Android Chrome & Samsung Internet
 * tout en réduisant l'empreinte RAM/CPU sur les téléphones moins puissants.
 */
async function loadBlobAsCanvas(blob: Blob, maxSide = 512): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');

  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  } catch {
    bitmap = null;
  }

  if (bitmap) {
    try {
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Impossible de lire la photo sélectionnée.');
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return canvas;
    } finally {
      bitmap.close();
    }
  }

  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Impossible de lire la photo sélectionnée.'));
      el.src = url;
    });

    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const scale = Math.min(1, maxSide / Math.max(w, h, 1));
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Impossible de lire la photo sélectionnée.');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function detectWithLightThenHeavy(
  faceapi: FaceApiModule,
  input: HTMLCanvasElement
) {
  // Passe 1 (ultra-rapide, 193 Ko) : TinyFaceDetector standard
  let detections = await faceapi
    .detectAllFaces(
      input,
      new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.4 })
    )
    .withFaceLandmarks()
    .withFaceDescriptors();

  // Passe 2 (légère) : TinyFaceDetector plus haute résolution / plus souple (frange, angle)
  if (detections.length === 0) {
    detections = await faceapi
      .detectAllFaces(
        input,
        new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.25 })
      )
      .withFaceLandmarks()
      .withFaceDescriptors();
  }

  // Passe 3 (secours uniquement si besoin) : charge SSD MobileNet à la demande
  if (detections.length === 0) {
    await ensureSsdLoaded(faceapi);
    detections = await faceapi
      .detectAllFaces(input, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.25 }))
      .withFaceLandmarks()
      .withFaceDescriptors();
  }

  return detections;
}

export type FaceCenter = {
  x: number;
  y: number;
};

type SingleFaceExtraction = {
  descriptor: Float32Array;
  center: FaceCenter;
};

async function extractSingleDescriptor(
  faceapi: FaceApiModule,
  input: HTMLCanvasElement,
  contextLabel: 'photo' | 'selfie'
): Promise<SingleFaceExtraction> {
  let detections = await detectWithLightThenHeavy(faceapi, input);

  // Secours GPU mobile (ex. ARM Mali sur Samsung Exynos A35/A54/A55 où WebGL float16 peut renvoyer NaN -> 0 visage)
  const tfRuntime = faceapi.tf as unknown as TfRuntime | undefined;
  if (detections.length === 0 && tfRuntime?.getBackend && tfRuntime?.setBackend) {
    const currentBackend = tfRuntime.getBackend();
    if (currentBackend !== 'cpu') {
      try {
        await tfRuntime.setBackend('cpu');
        if (tfRuntime.ready) await tfRuntime.ready();
        detections = await detectWithLightThenHeavy(faceapi, input);
      } catch {
        // Ignore si le basculement CPU échoue
      }
    }
  }

  if (detections.length === 0) {
    throw new Error(
      contextLabel === 'photo'
        ? "Aucun visage clairement visible n'a été détecté sur la photo choisie."
        : "Aucun visage détecté sur le selfie. Place-toi face à la caméra dans un endroit bien éclairé."
    );
  }

  if (detections.length > 1) {
    throw new Error(
      contextLabel === 'photo'
        ? 'Plusieurs visages détectés sur ta photo de profil. Choisis une photo où tu es seul(e).'
        : 'Plusieurs visages détectés devant la caméra. Assure-toi d’être seul(e) dans le cadre.'
    );
  }

  const box = detections[0].detection.box;
  const rawX = ((box.x + box.width * 0.5) / Math.max(1, input.width)) * 100;
  // 0.42 au lieu de 0.5 garde de l'air au-dessus du front / des cheveux pour un cadrage portrait naturel
  const rawY = ((box.y + box.height * 0.42) / Math.max(1, input.height)) * 100;

  return {
    descriptor: detections[0].descriptor,
    center: {
      x: Math.min(95, Math.max(5, Math.round(rawX))),
      y: Math.min(90, Math.max(5, Math.round(rawY))),
    },
  };
}

export type FaceMatchResult = {
  matched: boolean;
  distance: number;
  faceCenter: FaceCenter;
};

/**
 * Compare la photo de profil candidate avec un selfie capturé en direct sur canvas.
 * Retourne aussi le point focal du visage (0..100 %) pour un cadrage automatique à 0 coût sur /vote.
 * RGPD : détruit immédiatement les pixels des canvas temporaires et efface les vecteurs 128D en mémoire.
 */
export async function verifyProfileWithLiveSelfie(
  profileBlob: Blob,
  selfieCanvas: HTMLCanvasElement
): Promise<FaceMatchResult> {
  let profileCanvas: HTMLCanvasElement | null = null;
  let profileDescriptor: Float32Array | null = null;
  let selfieDescriptor: Float32Array | null = null;

  try {
    const faceapi = await getFaceApi();
    profileCanvas = await loadBlobAsCanvas(profileBlob, 512);

    const profileFace = await extractSingleDescriptor(faceapi, profileCanvas, 'photo');
    profileDescriptor = profileFace.descriptor;

    const selfieFace = await extractSingleDescriptor(faceapi, selfieCanvas, 'selfie');
    selfieDescriptor = selfieFace.descriptor;

    const distance = faceapi.euclideanDistance(profileDescriptor, selfieDescriptor);

    return {
      matched: distance < FACE_DISTANCE_THRESHOLD,
      distance,
      faceCenter: profileFace.center,
    };
  } finally {
    // Nettoyage mémoire RGPD immédiat : les pixels et vecteurs ne sont jamais conservés
    for (const c of [selfieCanvas, profileCanvas]) {
      if (!c) continue;
      const ctx = c.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, c.width, c.height);
      c.width = 0;
      c.height = 0;
    }

    if (profileDescriptor) profileDescriptor.fill(0);
    if (selfieDescriptor) selfieDescriptor.fill(0);
  }
}
