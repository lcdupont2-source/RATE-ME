// VERIFICATION FACIALE 100 % NAVIGATEUR (@vladmandic/face-api) — 0 € API, RGPD strict
export const FACE_DISTANCE_THRESHOLD = 0.58;
const MODELS_URL = '/models';

type FaceApiModule = typeof import('@vladmandic/face-api');

let faceApiInstance: FaceApiModule | null = null;
let modelsLoadPromise: Promise<FaceApiModule> | null = null;

async function getFaceApi(): Promise<FaceApiModule> {
  if (typeof window === 'undefined') {
    throw new Error('La vérification faciale fonctionne uniquement dans le navigateur.');
  }

  if (faceApiInstance) return faceApiInstance;

  if (!modelsLoadPromise) {
    modelsLoadPromise = (async () => {
      const faceapi = await import('@vladmandic/face-api');
      await Promise.all([
        faceapi.nets.ssdMobilenetv1.loadFromUri(MODELS_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODELS_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODELS_URL),
      ]);
      faceApiInstance = faceapi;
      return faceapi;
    })().catch((err) => {
      modelsLoadPromise = null;
      throw err;
    });
  }

  return modelsLoadPromise;
}

export async function preloadFaceModels(): Promise<void> {
  await getFaceApi();
}

async function loadBlobAsImage(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob);
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Impossible de lire la photo sélectionnée."));
      img.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function extractSingleDescriptor(
  faceapi: FaceApiModule,
  input: HTMLImageElement | HTMLCanvasElement,
  contextLabel: 'photo' | 'selfie'
): Promise<Float32Array> {
  // Passe 1 : détection standard (évite les faux positifs)
  let detections = await faceapi
    .detectAllFaces(input, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.45 }))
    .withFaceLandmarks()
    .withFaceDescriptors();

  // Passe 2 : si aucun visage trouvé (frange, lumière douce, léger angle), on relance plus souplement
  if (detections.length === 0) {
    detections = await faceapi
      .detectAllFaces(input, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.22 }))
      .withFaceLandmarks()
      .withFaceDescriptors();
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

  return detections[0].descriptor;
}

export type FaceMatchResult = {
  matched: boolean;
  distance: number;
};

/**
 * Compare la photo de profil candidate avec un selfie capturé en direct sur canvas.
 * RGPD : détruit immédiatement les pixels du canvas selfie et efface les vecteurs 128D en mémoire.
 */
export async function verifyProfileWithLiveSelfie(
  profileBlob: Blob,
  selfieCanvas: HTMLCanvasElement
): Promise<FaceMatchResult> {
  let profileDescriptor: Float32Array | null = null;
  let selfieDescriptor: Float32Array | null = null;

  try {
    const faceapi = await getFaceApi();
    const profileImg = await loadBlobAsImage(profileBlob);

    profileDescriptor = await extractSingleDescriptor(faceapi, profileImg, 'photo');
    selfieDescriptor = await extractSingleDescriptor(faceapi, selfieCanvas, 'selfie');

    const distance = faceapi.euclideanDistance(profileDescriptor, selfieDescriptor);

    return {
      matched: distance < FACE_DISTANCE_THRESHOLD,
      distance,
    };
  } finally {
    // Nettoyage mémoire RGPD immédiat : le selfie n'est jamais conservé
    const ctx = selfieCanvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, selfieCanvas.width, selfieCanvas.height);
    }
    selfieCanvas.width = 0;
    selfieCanvas.height = 0;

    if (profileDescriptor) profileDescriptor.fill(0);
    if (selfieDescriptor) selfieDescriptor.fill(0);
  }
}
