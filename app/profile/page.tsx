// PAGE PROFIL : photo verifiee par selfie en direct, infos, stats Glicko-2 (quota 15 duels) et fiabilite
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import ScoreStats from '@/components/profile/ScoreStats';
import AttractivenessCurve from '@/components/profile/AttractivenessCurve';
import SelfieVerificationModal from '@/components/profile/SelfieVerificationModal';
import { compressImage } from '@/lib/compressImage';
import { REQUIRED_DUELS_QUOTA, reliabilityTo100 } from '@/lib/glicko';

type GlickoStatsRow = {
  photo_id: string | null;
  is_verified: boolean;
  rating: number | null;
  rd: number | null;
  duels_count: number;
  wins_count: number | null;
  votes_cast_count: number;
  quota_required: number;
  is_unlocked: boolean;
  reliability: number | string;
  percentile: number | null;
  segment_count: number;
};

type ProfileData = {
  pseudo: string | null;
  age: number | null;
  is_public: boolean;
  gender: string | null;
  preference: string;
  reliability: number;
  votes_cast_count: number;
  quota_required: number;
  is_unlocked: boolean;
  photo_id: string | null;
  photo_url: string | null;
  is_verified: boolean;
  rating: number | null;
  rd: number | null;
  duels_count: number;
  wins_count: number | null;
  percentile: number | null;
  segment_count: number;
};

type PendingPhoto = {
  blob: Blob;
  extension: string;
  previewUrl: string;
};

const GENDER_OPTIONS = [
  { value: 'homme', label: 'Homme' },
  { value: 'femme', label: 'Femme' },
];

const PREFERENCE_OPTIONS = [
  { value: 'femme', label: 'Femmes' },
  { value: 'homme', label: 'Hommes' },
  { value: 'tous', label: 'Tout le monde' },
];

const PREFERENCE_HELP: Record<string, string> = {
  femme: 'Tu votes sur des duels de femmes, et seules des femmes votent sur ta photo.',
  homme: 'Tu votes sur des duels d\u2019hommes, et seuls des hommes votent sur ta photo.',
  tous: 'Tu votes sur tous les duels, et tout le monde peut voter sur ta photo.',
};

const PREFERENCE_SHORT: Record<string, string> = {
  femme: 'femmes uniquement',
  homme: 'hommes uniquement',
  tous: 'tout le monde',
};

function OptionGroup({
  options,
  value,
  onChange,
}: {
  options: { value: string; label: string }[];
  value: string | null;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex gap-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={`flex-1 py-2 text-sm rounded-lg border transition cursor-pointer ${
            value === option.value
              ? 'bg-indigo-600 text-white border-indigo-500'
              : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

type ProfileFetchResult = {
  profile: ProfileData | null;
  pseudoInput: string;
  ageInput: string;
  isPublicInput: boolean;
  genderInput: string | null;
  preferenceInput: string;
  showInfoForm: boolean;
};

async function fetchProfileData(): Promise<ProfileFetchResult> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      profile: null,
      pseudoInput: '',
      ageInput: '',
      isPublicInput: true,
      genderInput: null,
      preferenceInput: 'tous',
      showInfoForm: true,
    };
  }

  const [{ data: profileRow }, { data: photoRow }, { data: statsData }] = await Promise.all([
    supabase
      .from('profiles')
      .select('pseudo, age, is_public, gender, rate_gender, rated_by_gender, reliability, votes_cast_count')
      .eq('id', user.id)
      .single(),
    supabase
      .from('photos')
      .select('id, image_url, is_verified')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.rpc('get_my_glicko_stats'),
  ]);

  const statsRow = (Array.isArray(statsData) ? statsData[0] : statsData) as
    | GlickoStatsRow
    | undefined;

  const preference =
    profileRow?.rate_gender && profileRow.rate_gender === profileRow.rated_by_gender
      ? profileRow.rate_gender
      : 'tous';

  const votesCastCount = Number(statsRow?.votes_cast_count ?? profileRow?.votes_cast_count ?? 0);
  const quotaRequired = Number(statsRow?.quota_required ?? REQUIRED_DUELS_QUOTA);

  return {
    profile: {
      pseudo: profileRow?.pseudo ?? null,
      age: profileRow?.age ?? null,
      is_public: profileRow?.is_public ?? true,
      gender: profileRow?.gender ?? null,
      preference,
      reliability: Number(statsRow?.reliability ?? profileRow?.reliability ?? 1),
      votes_cast_count: votesCastCount,
      quota_required: quotaRequired,
      is_unlocked: statsRow?.is_unlocked ?? votesCastCount >= quotaRequired,
      photo_id: photoRow?.id ?? null,
      photo_url: photoRow?.image_url ?? null,
      is_verified: Boolean(photoRow?.is_verified ?? statsRow?.is_verified ?? false),
      rating: statsRow?.rating !== null && statsRow?.rating !== undefined ? Number(statsRow.rating) : null,
      rd: statsRow?.rd !== null && statsRow?.rd !== undefined ? Number(statsRow.rd) : null,
      duels_count: Number(statsRow?.duels_count ?? 0),
      wins_count:
        statsRow?.wins_count !== null && statsRow?.wins_count !== undefined
          ? Number(statsRow.wins_count)
          : null,
      percentile:
        statsRow?.percentile !== null && statsRow?.percentile !== undefined
          ? Number(statsRow.percentile)
          : null,
      segment_count: Number(statsRow?.segment_count ?? 0),
    },
    pseudoInput: profileRow?.pseudo ?? '',
    ageInput: profileRow?.age ? String(profileRow.age) : '',
    isPublicInput: profileRow?.is_public ?? true,
    genderInput: profileRow?.gender ?? null,
    preferenceInput: preference,
    showInfoForm: !(profileRow?.pseudo && profileRow?.age && profileRow?.gender),
  };
}

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [pseudoInput, setPseudoInput] = useState('');
  const [ageInput, setAgeInput] = useState('');
  const [isPublicInput, setIsPublicInput] = useState(true);
  const [genderInput, setGenderInput] = useState<string | null>(null);
  const [preferenceInput, setPreferenceInput] = useState('tous');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [deletingPhoto, setDeletingPhoto] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [showReliabilityHelp, setShowReliabilityHelp] = useState(false);
  const [showPhotoWarning, setShowPhotoWarning] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showDeleteAccountConfirm, setShowDeleteAccountConfirm] = useState(false);
  const [showInfoForm, setShowInfoForm] = useState(true);
  const [pendingPhoto, setPendingPhoto] = useState<PendingPhoto | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const applyProfileResult = useCallback((result: ProfileFetchResult) => {
    setProfile(result.profile);
    setPseudoInput(result.pseudoInput);
    setAgeInput(result.ageInput);
    setIsPublicInput(result.isPublicInput);
    setGenderInput(result.genderInput);
    setPreferenceInput(result.preferenceInput);
    setShowInfoForm(result.showInfoForm);
    setLoading(false);
  }, []);

  const loadProfile = useCallback(async () => {
    const result = await fetchProfileData();
    applyProfileResult(result);
  }, [applyProfileResult]);

  useEffect(() => {
    let cancelled = false;
    fetchProfileData().then((result) => {
      if (!cancelled) applyProfileResult(result);
    });
    return () => {
      cancelled = true;
    };
  }, [applyProfileResult]);

  const clearPendingPhoto = useCallback(() => {
    setPendingPhoto((prev) => {
      if (prev) URL.revokeObjectURL(prev.previewUrl);
      return null;
    });
  }, []);

  useEffect(() => {
    return () => {
      if (pendingPhoto) URL.revokeObjectURL(pendingPhoto.previewUrl);
    };
  }, [pendingPhoto]);

  const handleSave = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const ageValue = parseInt(ageInput, 10);
    if (isNaN(ageValue) || ageValue < 16 || ageValue > 120) {
      setMessage('Tu dois avoir au moins 16 ans (âge entre 16 et 120).');
      return;
    }

    if (!pseudoInput.trim()) {
      setMessage('Merci de choisir un pseudo.');
      return;
    }

    if (!genderInput) {
      setMessage("Merci d'indiquer si tu es un homme ou une femme.");
      return;
    }

    setSaving(true);
    setMessage(null);

    const { data, error } = await supabase
      .from('profiles')
      .update({
        pseudo: pseudoInput.trim(),
        age: ageValue,
        is_public: isPublicInput,
        gender: genderInput,
        rate_gender: preferenceInput,
        rated_by_gender: preferenceInput,
      })
      .eq('id', user.id)
      .select();

    setSaving(false);

    if (error) {
      setMessage(`Erreur : ${error.message}`);
      return;
    }

    if (!data || data.length === 0) {
      setMessage("Rien n'a été enregistré : profil introuvable ou modification bloquée.");
      return;
    }

    setMessage('Profil mis à jour.');
    loadProfile();
  };

  const closeInfoForm = () => {
    if (!profile) return;
    setPseudoInput(profile.pseudo ?? '');
    setAgeInput(profile.age ? String(profile.age) : '');
    setIsPublicInput(profile.is_public);
    setGenderInput(profile.gender);
    setPreferenceInput(profile.preference);
    setMessage(null);
    setShowInfoForm(false);
  };

  const handleChangePhotoClick = () => {
    setShowPhotoWarning(true);
  };

  // Étape 1 : l'utilisateur choisit sa photo -> compression locale -> ouverture obligatoire de la vérification selfie
  const handlePhotoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !profile) return;

    if (!file.type.startsWith('image/')) {
      setMessage('Merci de choisir une image.');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setMessage('Image trop lourde (20 Mo maximum avant compression).');
      return;
    }

    setMessage(null);
    setUploadingPhoto(true);

    try {
      const compressed = await compressImage(file);
      if (compressed.blob.size > 5 * 1024 * 1024) {
        setUploadingPhoto(false);
        setMessage('Image encore trop lourde après compression (5 Mo maximum).');
        return;
      }

      const previewUrl = URL.createObjectURL(compressed.blob);
      setPendingPhoto({
        blob: compressed.blob,
        extension: compressed.extension,
        previewUrl,
      });
    } catch {
      setMessage("Impossible de préparer l'image. Essaie une autre photo.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  // Étape 2 : uniquement appelée une fois que le selfie en direct a validé l'identité (distance < 0.55)
  const handleVerifiedUpload = async () => {
    if (!pendingPhoto || !profile) return;

    const { blob: uploadBlob, extension } = pendingPhoto;
    clearPendingPhoto();

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    setUploadingPhoto(true);
    setMessage('Identité confirmée ! Envoi de ta photo vérifiée...');

    const filePath = `${user.id}/${Date.now()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from('photos')
      .upload(filePath, uploadBlob, { contentType: uploadBlob.type });

    if (uploadError) {
      setUploadingPhoto(false);
      setMessage(`Erreur d'envoi : ${uploadError.message}`);
      return;
    }

    const { data: urlData } = supabase.storage.from('photos').getPublicUrl(filePath);
    const newUrl = urlData.publicUrl;

    const oldPhotoId = profile.photo_id;
    const oldPhotoUrl = profile.photo_url;

    const { data: inserted, error: insertError } = await supabase
      .from('photos')
      .insert({ user_id: user.id, image_url: newUrl, is_verified: true })
      .select('id')
      .single();

    if (insertError || !inserted) {
      await supabase.storage.from('photos').remove([filePath]);
      setUploadingPhoto(false);
      setMessage(`Erreur : ${insertError ? insertError.message : 'photo non enregistrée.'}`);
      return;
    }

    if (oldPhotoId) {
      const { data: deleted, error: deleteError } = await supabase
        .from('photos')
        .delete()
        .eq('id', oldPhotoId)
        .select();

      if (deleteError || !deleted || deleted.length === 0) {
        await supabase.from('photos').delete().eq('id', inserted.id);
        await supabase.storage.from('photos').remove([filePath]);
        setUploadingPhoto(false);
        setMessage(
          `Erreur : l'ancienne photo n'a pas pu être remplacée. ${deleteError ? deleteError.message : ''}`
        );
        return;
      }

      if (oldPhotoUrl) {
        const marker = '/object/public/photos/';
        const index = oldPhotoUrl.indexOf(marker);
        if (index !== -1) {
          const oldPath = decodeURIComponent(oldPhotoUrl.substring(index + marker.length));
          await supabase.storage.from('photos').remove([oldPath]);
        }
      }
    }

    setUploadingPhoto(false);
    setMessage(
      oldPhotoId
        ? 'Photo vérifiée et mise à jour ! Ton score Glicko-2 repart à 1500.'
        : 'Photo vérifiée et ajoutée aux duels !'
    );
    loadProfile();
  };

  const handleDeletePhoto = async () => {
    if (!profile?.photo_id || deletingPhoto) return;

    setDeletingPhoto(true);
    setMessage(null);

    const photoId = profile.photo_id;
    const photoUrl = profile.photo_url;

    const { data: deleted, error } = await supabase
      .from('photos')
      .delete()
      .eq('id', photoId)
      .select('id');

    if (error || !deleted || deleted.length === 0) {
      setDeletingPhoto(false);
      setShowDeleteConfirm(false);
      setMessage(`Erreur lors de la suppression : ${error ? error.message : 'action refusée.'}`);
      return;
    }

    if (photoUrl) {
      const marker = '/object/public/photos/';
      const index = photoUrl.indexOf(marker);
      if (index !== -1) {
        const storagePath = decodeURIComponent(photoUrl.substring(index + marker.length));
        await supabase.storage.from('photos').remove([storagePath]);
      }
    }

    setDeletingPhoto(false);
    setShowDeleteConfirm(false);
    setMessage('Ta photo de profil a bien été supprimée.');
    loadProfile();
  };

  // RGPD : effacement définitif du compte, des photos Storage et de toutes les données
  const handleDeleteAccount = async () => {
    if (deletingAccount) return;
    setDeletingAccount(true);
    setMessage(null);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setDeletingAccount(false);
      return;
    }

    // 1. Supprime tous les fichiers du dossier utilisateur dans Storage
    const { data: files } = await supabase.storage.from('photos').list(user.id);
    if (files && files.length > 0) {
      const paths = files.map((f) => `${user.id}/${f.name}`);
      await supabase.storage.from('photos').remove(paths);
    }

    // 2. Efface définitivement le compte et toutes ses données en base (cascade)
    const { error } = await supabase.rpc('delete_my_account');
    if (error) {
      setDeletingAccount(false);
      setShowDeleteAccountConfirm(false);
      setMessage(`Erreur lors de la suppression du compte : ${error.message}`);
      return;
    }

    await supabase.auth.signOut();
    router.replace('/');
    router.refresh();
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64 text-slate-400">Chargement...</div>;
  }

  if (!profile) {
    return (
      <div className="max-w-md mx-auto text-center py-16 px-4 space-y-4">
        <p className="text-slate-300">Connecte-toi avec Google pour voir ton profil.</p>
        <Link
          href="/"
          className="inline-block px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-lg transition"
        >
          Connexion Google
        </Link>
      </div>
    );
  }

  const reliability100 = reliabilityTo100(profile.reliability);
  const infoComplete = !!(profile.pseudo && profile.age && profile.gender);

  return (
    <div className="max-w-md mx-auto py-6 sm:py-10 px-4 text-slate-100 w-full">
      <h1 className="text-xl sm:text-2xl font-bold mb-5 text-center text-white">Mon profil</h1>

      <div className="relative w-48 h-48 mx-auto mb-4">
        {profile.photo_url ? (
          <img
            src={profile.photo_url}
            alt="Ma photo"
            className="w-48 h-48 object-cover rounded-full shadow-lg ring-2 ring-slate-800"
          />
        ) : (
          <div className="w-48 h-48 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 text-sm">
            Aucune photo
          </div>
        )}

        {profile.photo_url && (
          <span
            className={`absolute bottom-1 right-1 text-xs font-semibold px-2.5 py-1 rounded-full border shadow ${
              profile.is_verified
                ? 'bg-emerald-950/90 border-emerald-600 text-emerald-300'
                : 'bg-amber-950/90 border-amber-600 text-amber-300'
            }`}
          >
            {profile.is_verified ? '✓ Vérifiée' : 'Non vérifiée'}
          </span>
        )}
      </div>

      {profile.photo_url && !profile.is_verified && (
        <div className="mb-4 bg-amber-950/40 border border-amber-800/70 rounded-xl p-3 text-xs text-amber-200 text-center">
          Ta photo actuelle n&apos;est pas vérifiée par selfie et n&apos;apparaît pas encore dans les
          duels. Clique sur « Changer ma photo » pour la valider par selfie en direct.
        </div>
      )}

      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={handleChangePhotoClick}
            disabled={uploadingPhoto || deletingPhoto}
            className="px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-500 disabled:opacity-50 transition cursor-pointer"
          >
            {uploadingPhoto
              ? 'Traitement en cours...'
              : profile.photo_url
              ? 'Changer & vérifier ma photo'
              : 'Ajouter & vérifier ma photo'}
          </button>

          {profile.photo_id && (
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              disabled={uploadingPhoto || deletingPhoto}
              title="Supprimer ma photo de profil"
              aria-label="Supprimer ma photo de profil"
              className="p-2 bg-slate-900 border border-slate-700 text-slate-400 hover:text-red-400 hover:border-red-800/80 hover:bg-red-950/40 rounded-lg disabled:opacity-50 transition cursor-pointer"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 6h18" />
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
              </svg>
            </button>
          )}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handlePhotoSelected}
          disabled={uploadingPhoto || deletingPhoto}
          className="hidden"
        />
        <p className="text-xs text-slate-400 mt-2">
          {profile.photo_url
            ? 'Vérification selfie requise · Remplacer ta photo réinitialise ton score.'
            : 'Un selfie en direct (jamais enregistré) confirme ton identité.'}
        </p>
      </div>

      {showInfoForm ? (
        <>
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-200 mb-2">Pseudo</label>
            <input
              type="text"
              value={pseudoInput}
              onChange={(e) => setPseudoInput(e.target.value)}
              placeholder="Ton pseudo"
              maxLength={30}
              className="w-full bg-slate-900 border border-slate-700 text-white placeholder-slate-400 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-200 mb-2">Âge</label>
            <input
              type="number"
              value={ageInput}
              onChange={(e) => setAgeInput(e.target.value)}
              placeholder="Ton âge"
              className="w-full bg-slate-900 border border-slate-700 text-white placeholder-slate-400 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="mb-4 bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-4">
            <div>
              <p className="text-sm font-medium text-slate-200 mb-2">Je suis</p>
              <OptionGroup options={GENDER_OPTIONS} value={genderInput} onChange={setGenderInput} />
            </div>

            <div>
              <p className="text-sm font-medium text-slate-200 mb-2">Catégorie de duels</p>
              <OptionGroup
                options={PREFERENCE_OPTIONS}
                value={preferenceInput}
                onChange={setPreferenceInput}
              />
              <p className="text-xs text-slate-400 mt-2">{PREFERENCE_HELP[preferenceInput]}</p>
            </div>
          </div>

          <div className="mb-6 flex items-center justify-between bg-slate-900 border border-slate-800 rounded-lg p-4">
            <div>
              <p className="text-sm font-medium text-slate-200">
                {isPublicInput ? '🌍 Profil public' : '🔒 Profil anonyme'}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {isPublicInput
                  ? 'Les autres voient ton pseudo et ton âge pendant les duels.'
                  : 'Les autres ne voient ni ton pseudo ni ton âge, seulement ta photo.'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isPublicInput}
              aria-label="Basculer entre profil public et anonyme"
              onClick={() => setIsPublicInput(!isPublicInput)}
              className={`ml-4 shrink-0 w-12 h-7 rounded-full transition relative cursor-pointer ${
                isPublicInput ? 'bg-indigo-600' : 'bg-slate-700'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full transition-transform ${
                  isPublicInput ? 'translate-x-5' : ''
                }`}
              />
            </button>
          </div>

          <div className="mb-6 space-y-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="w-full py-3 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-500 disabled:opacity-50 transition cursor-pointer"
            >
              {saving ? 'Enregistrement...' : 'Enregistrer'}
            </button>

            {infoComplete && (
              <button
                type="button"
                onClick={closeInfoForm}
                className="w-full text-sm text-slate-400 hover:text-slate-200 transition cursor-pointer"
              >
                Annuler
              </button>
            )}
          </div>
        </>
      ) : (
        <div className="mb-6 text-center">
          <p className="text-xl font-semibold text-white">
            {profile.pseudo}, {profile.age} ans
          </p>
          <p className="text-sm text-slate-300 mt-1">
            {profile.gender === 'homme' ? 'Homme' : 'Femme'} &middot; Duels :{' '}
            {PREFERENCE_SHORT[profile.preference]} &middot;{' '}
            {profile.is_public ? 'Profil public' : 'Profil anonyme'}
          </p>
          <button
            type="button"
            onClick={() => setShowInfoForm(true)}
            className="mt-2 text-sm text-indigo-400 hover:text-indigo-300 underline cursor-pointer"
          >
            Modifier mes informations
          </button>
        </div>
      )}

      {message && <p className="text-sm text-center text-indigo-300 mb-6">{message}</p>}

      <ScoreStats
        hasPhoto={!!profile.photo_id}
        isVerified={profile.is_verified}
        rating={profile.rating}
        rd={profile.rd}
        duelsCount={profile.duels_count}
        winsCount={profile.wins_count}
        votesCastCount={profile.votes_cast_count}
        quotaRequired={profile.quota_required}
        isUnlocked={profile.is_unlocked}
        percentile={profile.percentile}
        segmentCount={profile.segment_count}
      />

      <AttractivenessCurve
        myRating={profile.rating}
        myDuelsCount={profile.duels_count}
        hasPhoto={!!profile.photo_id}
        isVerified={profile.is_verified}
        isUnlocked={profile.is_unlocked}
      />

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 mt-4 space-y-4">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-slate-200">Ta fiabilité de votant</span>
          <button
            type="button"
            onClick={() => setShowReliabilityHelp(!showReliabilityHelp)}
            aria-label="Explication de la fiabilité de votant"
            className="w-5 h-5 rounded-full bg-slate-700 text-slate-200 text-xs font-bold hover:bg-indigo-600 hover:text-white transition cursor-pointer"
          >
            ?
          </button>
        </div>

        {showReliabilityHelp && (
          <div className="text-xs text-slate-300 bg-slate-950 border border-slate-800 rounded-lg p-3 leading-relaxed space-y-2">
            <p>
              <span className="font-semibold text-white">Fiabilité Glicko-2 :</span> plus tes choix
              en duels sont cohérents avec le consensus établi, plus ton poids de vote augmente
              (jusqu&apos;à 2×). Des clics aléatoires ou trolls font baisser ton poids. Un nouveau
              compte démarre à 50 / 100.
            </p>
            <p>
              <span className="font-semibold text-white">Quota de duels :</span> il faut voter sur
              au moins {profile.quota_required} duels pour débloquer les statistiques de ta photo.
            </p>
          </div>
        )}

        <div>
          <div className="flex justify-between items-baseline mb-2">
            <span className="text-sm text-slate-400">Fiabilité</span>
            <span className="text-2xl font-bold text-indigo-400">{reliability100} / 100</span>
          </div>
          <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-500 transition-all"
              style={{ width: `${reliability100}%` }}
            />
          </div>
        </div>

        <div className="flex justify-between items-baseline pt-1 border-t border-slate-800">
          <span className="text-sm text-slate-400">Duels votés</span>
          <span className="text-xl font-semibold text-slate-100">{profile.votes_cast_count}</span>
        </div>
      </div>

      {/* Contrôle RGPD : suppression complète du compte et des données */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 mt-6 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-slate-200">Confidentialité &amp; RGPD</p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Efface définitivement ta photo, tes votes et ton compte.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowDeleteAccountConfirm(true)}
          disabled={deletingAccount}
          className="shrink-0 px-3 py-1.5 text-xs font-medium text-red-400 border border-red-900/80 bg-red-950/30 hover:bg-red-950/70 rounded-lg transition cursor-pointer"
        >
          Supprimer mes données
        </button>
      </div>

      {showPhotoWarning && (
        <div
          onClick={() => setShowPhotoWarning(false)}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-900 border border-slate-800 text-slate-100 rounded-xl p-6 w-full max-w-sm shadow-xl"
          >
            <h2 className="text-lg font-bold mb-3 text-white">
              {profile.photo_id ? '⚠️ Changer de photo ?' : '📸 Ajouter & vérifier ta photo'}
            </h2>

            {profile.photo_id && (
              <p className="text-sm text-slate-300 mb-4 leading-relaxed">
                En changeant de photo, ton score Glicko-2 et ton historique de duels seront{' '}
                <span className="font-semibold text-white">remis à zéro</span>. Action définitive.
              </p>
            )}

            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 mb-6">
              <p className="text-sm font-semibold text-slate-200 mb-1">Règles &amp; Vérification</p>
              <ul className="text-sm text-slate-300 space-y-1 list-disc list-inside">
                <li>Un seul visage humain clairement visible.</li>
                <li>Vérification obligatoire par selfie caméra en direct (jamais stocké).</li>
                <li>Aucune nudité ni violence.</li>
              </ul>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowPhotoWarning(false)}
                className="flex-1 py-2 border border-slate-700 rounded-lg text-slate-300 hover:bg-slate-800 transition cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowPhotoWarning(false);
                  fileInputRef.current?.click();
                }}
                className="flex-1 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-500 transition cursor-pointer"
              >
                Choisir une photo
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeleteConfirm && (
        <div
          onClick={() => !deletingPhoto && setShowDeleteConfirm(false)}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-900 border border-slate-800 text-slate-100 rounded-xl p-6 w-full max-w-sm shadow-xl"
          >
            <h2 className="text-lg font-bold mb-2 text-white">🗑️ Supprimer ta photo ?</h2>
            <p className="text-sm text-slate-300 mb-6 leading-relaxed">
              Ta photo sera retirée des duels et son score Glicko-2 ainsi que son historique seront{' '}
              <span className="font-semibold text-white">définitivement supprimés</span>. Ton
              quota de votes effectués reste conservé.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deletingPhoto}
                className="flex-1 py-2 border border-slate-700 rounded-lg text-slate-300 hover:bg-slate-800 disabled:opacity-50 transition cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleDeletePhoto}
                disabled={deletingPhoto}
                className="flex-1 py-2 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-500 disabled:opacity-50 transition cursor-pointer"
              >
                {deletingPhoto ? 'Suppression...' : 'Supprimer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeleteAccountConfirm && (
        <div
          onClick={() => !deletingAccount && setShowDeleteAccountConfirm(false)}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-900 border border-slate-800 text-slate-100 rounded-2xl p-6 w-full max-w-sm shadow-xl"
          >
            <h2 className="text-lg font-bold mb-2 text-white">⚠️ Effacer toutes tes données ?</h2>
            <p className="text-sm text-slate-300 mb-6 leading-relaxed">
              Ton compte, ta photo, ton classement Glicko-2 et ton historique de duels seront{' '}
              <span className="font-semibold text-white">définitivement effacés</span> de notre base
              de données. Cette action est irréversible.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteAccountConfirm(false)}
                disabled={deletingAccount}
                className="flex-1 py-2.5 border border-slate-700 rounded-xl text-slate-300 hover:bg-slate-800 disabled:opacity-50 transition cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deletingAccount}
                className="flex-1 py-2.5 bg-red-600 text-white font-semibold rounded-xl hover:bg-red-500 disabled:opacity-50 transition cursor-pointer"
              >
                {deletingAccount ? 'Suppression...' : 'Tout effacer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingPhoto && (
        <SelfieVerificationModal
          candidateBlob={pendingPhoto.blob}
          candidatePreviewUrl={pendingPhoto.previewUrl}
          isReplacing={!!profile.photo_id}
          onVerified={handleVerifiedUpload}
          onCancel={clearPendingPhoto}
        />
      )}
    </div>
  );
}
