// PAGE PROFIL : photo vérifiée par selfie en direct, infos, classement relatif et RGPD (FR/EN)
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import ScoreStats from '@/components/profile/ScoreStats';
import AttractivenessCurve from '@/components/profile/AttractivenessCurve';
import SelfieVerificationModal from '@/components/profile/SelfieVerificationModal';
import ShareCardModal from '@/components/profile/ShareCardModal';
import { compressImage } from '@/lib/compressImage';
import { REQUIRED_DUELS_QUOTA, reliabilityTo100 } from '@/lib/glicko';
import { useLanguage, translations } from '@/lib/i18n';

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
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user;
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
      .select(
        'pseudo, age, is_public, gender, rate_gender, rated_by_gender, reliability, votes_cast_count'
      )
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
      rating:
        statsRow?.rating !== null && statsRow?.rating !== undefined ? Number(statsRow.rating) : null,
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
  const { locale } = useLanguage();
  const t = translations[locale].profile;
  const tv = translations[locale].vote;

  const genderOptions = [
    { value: 'homme', label: t.man },
    { value: 'femme', label: t.woman },
  ];

  const preferenceOptions = [
    { value: 'femme', label: t.women },
    { value: 'homme', label: t.men },
    { value: 'tous', label: t.everyone },
  ];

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
  const [showShareModal, setShowShareModal] = useState(false);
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
      setMessage(t.msgAgeInvalid);
      return;
    }

    if (!pseudoInput.trim()) {
      setMessage(t.msgPseudoRequired);
      return;
    }

    if (!genderInput) {
      setMessage(t.msgGenderRequired);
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
      setMessage(error.message);
      return;
    }

    if (!data || data.length === 0) {
      setMessage(t.msgSaveBlocked);
      return;
    }

    setMessage(t.msgProfileUpdated);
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

  const handlePhotoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !profile) return;

    if (!file.type.startsWith('image/')) {
      setMessage(t.msgImageType);
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setMessage(t.msgImageTooBigRaw);
      return;
    }

    setMessage(null);
    setUploadingPhoto(true);

    try {
      const compressed = await compressImage(file);
      if (compressed.blob.size > 5 * 1024 * 1024) {
        setUploadingPhoto(false);
        setMessage(t.msgImageTooBigCompressed);
        return;
      }

      const previewUrl = URL.createObjectURL(compressed.blob);
      setPendingPhoto({
        blob: compressed.blob,
        extension: compressed.extension,
        previewUrl,
      });
    } catch {
      setMessage(t.msgImagePrepFail);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleVerifiedUpload = async () => {
    if (!pendingPhoto || !profile) return;

    const { blob: uploadBlob, extension } = pendingPhoto;
    clearPendingPhoto();

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    setUploadingPhoto(true);
    setMessage(t.msgUploadingVerified);

    const filePath = `${user.id}/${Date.now()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from('photos')
      .upload(filePath, uploadBlob, {
        contentType: uploadBlob.type,
        cacheControl: '31536000',
      });

    if (uploadError) {
      setUploadingPhoto(false);
      setMessage(uploadError.message);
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
      setMessage(insertError ? insertError.message : t.msgImagePrepFail);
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
        setMessage(deleteError ? deleteError.message : t.msgSaveBlocked);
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
    setMessage(oldPhotoId ? t.msgPhotoReplaced : t.msgPhotoAdded);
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
      setMessage(error ? error.message : t.msgSaveBlocked);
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
    setMessage(t.msgPhotoDeleted);
    loadProfile();
  };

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

    const { data: files } = await supabase.storage.from('photos').list(user.id);
    if (files && files.length > 0) {
      const paths = files.map((f) => `${user.id}/${f.name}`);
      await supabase.storage.from('photos').remove(paths);
    }

    const { error } = await supabase.rpc('delete_my_account');
    if (error) {
      setDeletingAccount(false);
      setShowDeleteAccountConfirm(false);
      setMessage(error.message);
      return;
    }

    await supabase.auth.signOut();
    router.replace('/');
    router.refresh();
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64 text-slate-400 text-sm">
        {t.loading}
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-md mx-auto text-center py-16 px-4 space-y-4">
        <p className="text-slate-300">{t.loggedOut}</p>
        <Link
          href="/"
          className="inline-block px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl transition"
        >
          {t.googleBtn}
        </Link>
      </div>
    );
  }

  const reliability100 = reliabilityTo100(profile.reliability);
  const infoComplete = !!(profile.pseudo && profile.age && profile.gender);

  return (
    <div className="max-w-md mx-auto py-6 sm:py-10 px-4 text-slate-100 w-full">
      <h1 className="text-xl sm:text-2xl font-bold mb-5 text-center text-white">{t.title}</h1>

      <div className="relative w-44 h-44 sm:w-48 sm:h-48 mx-auto mb-4">
        {profile.photo_url ? (
          <img
            src={profile.photo_url}
            alt={t.title}
            className="w-full h-full object-cover rounded-full shadow-lg ring-2 ring-slate-800"
          />
        ) : (
          <div className="w-full h-full rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 text-sm">
            {t.noPhoto}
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
            {profile.is_verified ? t.verifiedBadge : t.unverifiedBadge}
          </span>
        )}
      </div>

      {profile.photo_url && !profile.is_verified && (
        <div className="mb-4 bg-amber-950/40 border border-amber-800/70 rounded-xl p-3 text-xs text-amber-200 text-center">
          {t.unverifiedNotice}
        </div>
      )}

      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setShowPhotoWarning(true)}
            disabled={uploadingPhoto || deletingPhoto}
            className="px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-500 disabled:opacity-50 transition cursor-pointer"
          >
            {uploadingPhoto
              ? t.processing
              : profile.photo_url
              ? t.changePhoto
              : t.addPhoto}
          </button>

          {profile.photo_id && (
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              disabled={uploadingPhoto || deletingPhoto}
              title={t.deletePhotoAria}
              aria-label={t.deletePhotoAria}
              className="p-2.5 bg-slate-900 border border-slate-700 text-slate-400 hover:text-red-400 hover:border-red-800/80 hover:bg-red-950/40 rounded-xl disabled:opacity-50 transition cursor-pointer"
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
          {profile.photo_url ? t.replaceHint : t.addHint}
        </p>
      </div>

      {showInfoForm ? (
        <>
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-200 mb-2">{t.pseudoLabel}</label>
            <input
              type="text"
              value={pseudoInput}
              onChange={(e) => setPseudoInput(e.target.value)}
              placeholder={t.pseudoPlaceholder}
              maxLength={30}
              className="w-full bg-slate-900 border border-slate-700 text-white placeholder-slate-400 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-200 mb-2">{t.ageLabel}</label>
            <input
              type="number"
              value={ageInput}
              onChange={(e) => setAgeInput(e.target.value)}
              placeholder={t.agePlaceholder}
              className="w-full bg-slate-900 border border-slate-700 text-white placeholder-slate-400 rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="mb-4 bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4">
            <div>
              <p className="text-sm font-medium text-slate-200 mb-2">{t.iAm}</p>
              <OptionGroup options={genderOptions} value={genderInput} onChange={setGenderInput} />
            </div>

            <div>
              <p className="text-sm font-medium text-slate-200 mb-2">{t.duelCategory}</p>
              <OptionGroup
                options={preferenceOptions}
                value={preferenceInput}
                onChange={setPreferenceInput}
              />
              <p className="text-xs text-slate-400 mt-2">{t.prefHelp[preferenceInput]}</p>
            </div>
          </div>

          <div className="mb-6 flex items-center justify-between bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <div>
              <p className="text-sm font-medium text-slate-200">
                {isPublicInput ? t.publicProfile : t.anonProfile}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {isPublicInput ? t.publicDesc : t.anonDesc}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isPublicInput}
              aria-label={t.toggleAria}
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
              className="w-full py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-500 disabled:opacity-50 transition cursor-pointer"
            >
              {saving ? t.saving : t.save}
            </button>

            {infoComplete && (
              <button
                type="button"
                onClick={closeInfoForm}
                className="w-full text-sm text-slate-400 hover:text-slate-200 transition cursor-pointer"
              >
                {t.cancel}
              </button>
            )}
          </div>
        </>
      ) : (
        <div className="mb-6 text-center">
          <p className="text-xl font-semibold text-white">
            {profile.pseudo}, {profile.age} {tv.yearsOld}
          </p>
          <p className="text-sm text-slate-300 mt-1">
            {profile.gender === 'homme' ? t.man : t.woman} &middot; {t.duelsLabel} :{' '}
            {t.prefShort[profile.preference]} &middot;{' '}
            {profile.is_public ? t.publicShort : t.anonShort}
          </p>
          <button
            type="button"
            onClick={() => setShowInfoForm(true)}
            className="mt-2 text-sm text-indigo-400 hover:text-indigo-300 underline cursor-pointer"
          >
            {t.editInfo}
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
        onShareClick={() => setShowShareModal(true)}
      />

      <AttractivenessCurve
        myRating={profile.rating}
        myDuelsCount={profile.duels_count}
        hasPhoto={!!profile.photo_id}
        isVerified={profile.is_verified}
        isUnlocked={profile.is_unlocked}
      />

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 mt-4 space-y-4">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-slate-200">{t.voterReliabilityTitle}</span>
          <button
            type="button"
            onClick={() => setShowReliabilityHelp(!showReliabilityHelp)}
            aria-label={t.reliabilityAria}
            className="w-5 h-5 rounded-full bg-slate-700 text-slate-200 text-xs font-bold hover:bg-indigo-600 hover:text-white transition cursor-pointer"
          >
            ?
          </button>
        </div>

        {showReliabilityHelp && (
          <div className="text-xs text-slate-300 bg-slate-950 border border-slate-800 rounded-xl p-3 leading-relaxed space-y-2">
            <p>
              <span className="font-semibold text-white">{t.reliabilityHelp1Title}</span>{' '}
              {t.reliabilityHelp1Body}
            </p>
            <p>
              <span className="font-semibold text-white">{t.reliabilityHelp2Title}</span>{' '}
              {t.reliabilityHelp2Body(profile.quota_required)}
            </p>
          </div>
        )}

        <div>
          <div className="flex justify-between items-baseline mb-2">
            <span className="text-sm text-slate-400">{t.reliabilityLabel}</span>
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
          <span className="text-sm text-slate-400">{t.duelsVoted}</span>
          <span className="text-xl font-semibold text-slate-100">{profile.votes_cast_count}</span>
        </div>
      </div>

      {/* Contrôle RGPD : suppression complète du compte et des données */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 mt-6 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-slate-200">{t.gdprTitle}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">{t.gdprDesc}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowDeleteAccountConfirm(true)}
          disabled={deletingAccount}
          className="shrink-0 px-3 py-1.5 text-xs font-medium text-red-400 border border-red-900/80 bg-red-950/30 hover:bg-red-950/70 rounded-lg transition cursor-pointer"
        >
          {t.deleteDataBtn}
        </button>
      </div>

      {showPhotoWarning && (
        <div
          onClick={() => setShowPhotoWarning(false)}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-900 border border-slate-800 text-slate-100 rounded-2xl p-6 w-full max-w-sm shadow-xl"
          >
            <h2 className="text-lg font-bold mb-3 text-white">
              {profile.photo_id ? t.photoModalReplaceTitle : t.photoModalAddTitle}
            </h2>

            {profile.photo_id && (
              <p className="text-sm text-slate-300 mb-4 leading-relaxed">
                {t.photoModalReplaceDesc}
              </p>
            )}

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 mb-6">
              <p className="text-sm font-semibold text-slate-200 mb-1">{t.photoRulesTitle}</p>
              <ul className="text-sm text-slate-300 space-y-1 list-disc list-inside">
                <li>{t.photoRule1}</li>
                <li>{t.photoRule2}</li>
                <li>{t.photoRule3}</li>
              </ul>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowPhotoWarning(false)}
                className="flex-1 py-2.5 border border-slate-700 rounded-xl text-slate-300 hover:bg-slate-800 transition cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowPhotoWarning(false);
                  fileInputRef.current?.click();
                }}
                className="flex-1 py-2.5 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-500 transition cursor-pointer"
              >
                {t.choosePhotoBtn}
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
            className="bg-slate-900 border border-slate-800 text-slate-100 rounded-2xl p-6 w-full max-w-sm shadow-xl"
          >
            <h2 className="text-lg font-bold mb-2 text-white">{t.deletePhotoTitle}</h2>
            <p className="text-sm text-slate-300 mb-6 leading-relaxed">{t.deletePhotoDesc}</p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deletingPhoto}
                className="flex-1 py-2.5 border border-slate-700 rounded-xl text-slate-300 hover:bg-slate-800 disabled:opacity-50 transition cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={handleDeletePhoto}
                disabled={deletingPhoto}
                className="flex-1 py-2.5 bg-red-600 text-white font-semibold rounded-xl hover:bg-red-500 disabled:opacity-50 transition cursor-pointer"
              >
                {deletingPhoto ? t.deleting : t.deleteBtn}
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
            <h2 className="text-lg font-bold mb-2 text-white">{t.deleteAccountTitle}</h2>
            <p className="text-sm text-slate-300 mb-6 leading-relaxed">{t.deleteAccountDesc}</p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteAccountConfirm(false)}
                disabled={deletingAccount}
                className="flex-1 py-2.5 border border-slate-700 rounded-xl text-slate-300 hover:bg-slate-800 disabled:opacity-50 transition cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deletingAccount}
                className="flex-1 py-2.5 bg-red-600 text-white font-semibold rounded-xl hover:bg-red-500 disabled:opacity-50 transition cursor-pointer"
              >
                {deletingAccount ? t.deleting : t.deleteAllBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {showShareModal &&
        profile.photo_id &&
        profile.rating !== null &&
        profile.rd !== null &&
        profile.percentile !== null && (
          <ShareCardModal
            photoId={profile.photo_id}
            photoUrl={profile.photo_url}
            pseudo={profile.pseudo}
            isPublic={profile.is_public}
            rating={profile.rating}
            rd={profile.rd}
            duelsCount={profile.duels_count}
            winsCount={profile.wins_count ?? 0}
            percentile={profile.percentile}
            onClose={() => setShowShareModal(false)}
          />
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
