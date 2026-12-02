'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

export type Locale = 'fr' | 'en';

const STORAGE_KEY = 'rateme_locale';

type LanguageContextValue = {
  locale: Locale;
  setLocale: (next: Locale) => void;
};

const LanguageContext = createContext<LanguageContextValue>({
  locale: 'fr',
  setLocale: () => {},
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('fr');

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'fr' || saved === 'en') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLocaleState(saved);
      document.documentElement.lang = saved;
      return;
    }

    const browserLang = navigator.language?.toLowerCase() ?? 'fr';
    const detected: Locale = browserLang.startsWith('en') ? 'en' : 'fr';
    setLocaleState(detected);
    document.documentElement.lang = detected;
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, next);
      document.documentElement.lang = next;
    }
  }, []);

  return (
    <LanguageContext.Provider value={{ locale, setLocale }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export const translations = {
  fr: {
    nav: {
      duels: 'Duels',
      profile: 'Profil',
      rules: 'Règles',
      signIn: 'Connexion',
      signOut: 'Déconnexion',
    },
    home: {
      headlineTop: 'Deux portraits. Un choix ?',
      headlineAccent: 'Tranchez !',
      subtitle: 'Un geste spontané. Un classement sincère à la clé.',
      googleCta: 'Continuer avec Google',
      googleLoading: 'Redirection vers Google...',
      authError: 'La connexion Google a échoué ou a été annulée. Réessaie.',
      googleErrorPrefix: 'Erreur de connexion Google :',
      reassuranceFree: 'Gratuit',
      reassuranceAnon: 'Anonymat au choix',
      reassuranceDelete: 'Confidentialité',
      previewA: 'Portrait A',
      previewB: 'Portrait B',
      steps: [
        {
          num: '1',
          title: 'Le choix spontané',
          desc: 'Deux portraits, un seul geste selon votre première impression. Simple, fluide et sécurisé.',
        },
        {
          num: '2',
          title: 'Profils vérifiés · 100 % privé',
          desc: 'Un selfie instantané vérifie votre photo directement dans votre navigateur — jamais envoyé ni stocké.',
        },
        {
          num: '3',
          title: 'Votre position en clair',
          desc: 'Découvrez un classement relatif lisible (ex. Top 18 %) sur base d’un consensus pondéré.',
        },
      ],
      privacyLine: 'Vos photos vous appartiennent. Aucun partage tiers, effacement définitif à tout moment.',
      learnMore: 'Comment ça marche & confidentialité',
      termsLink: 'Conditions d’utilisation & Confidentialité',
      loading: 'Chargement...',
    },
    vote: {
      loading: 'Chargement des duels...',
      loggedOut: 'Connecte-toi avec Google pour participer aux duels.',
      googleBtn: 'Connexion Google',
      needsPhotoTitle: 'Ajoute d’abord ta photo de profil',
      needsPhotoDesc:
        'Pour participer aux duels et choisir entre deux portraits, tu dois d’abord ajouter et vérifier ta propre photo de profil.',
      needsPhotoVerifyDesc:
        'Ta photo actuelle n’est pas encore vérifiée par selfie. Vérifie-la dans ton profil pour accéder aux duels.',
      addPhotoBtn: 'Ajouter ma photo de profil',
      needsProfileTitle: 'Complète ton profil avant de voter',
      needsProfileDesc:
        'Indique ton genre, ton âge et tes préférences dans ton profil pour accéder aux duels de ta catégorie.',
      completeProfileBtn: 'Compléter mon profil',
      retry: 'Réessayer',
      emptyTitle: 'Plus aucun duel disponible',
      emptyDesc:
        'Tu as jugé tous les duels de photos vérifiées disponibles dans ta catégorie. Reviens bientôt ou consulte ton classement !',
      refresh: 'Actualiser',
      myProfile: 'Mon profil',
      statsUnlocked: (n: number) => `🎉 Stats débloquées (${n} duels)`,
      statsProgress: (n: number, q: number) => `Stats : ${n} / ${q} duels`,
      reliability: 'Fiabilité',
      myRank: 'Mon rang',
      desktopHint: 'Fie-toi à ta première impression · Touche un portrait ou utilise',
      anonymous: 'Profil anonyme',
      yearsOld: 'ans',
      verified: '✓ Vérifié',
      choose: 'Choisir',
      consensusMatch: '✓ Majorité',
      consensusMinority: '✦ Minorité',
      consensusNeutral: '✓ Enregistré',
      zoomAria: 'Agrandir la photo',
      reportAria: 'Signaler cette photo',
      spamToast: 'Clic trop rapide ou répétitif — vote neutralisé',
      unlockedToast: '🎉 15 duels atteints ! Tes statistiques sont débloquées.',
      loadError: 'Erreur lors du chargement des duels.',
      reportTitle: 'Signaler cette photo',
      reportSubtitle: 'Pourquoi signales-tu cette photo ?',
      cancel: 'Annuler',
      sending: 'Envoi...',
      reportBtn: 'Signaler',
      reportReasons: [
        { value: 'not_a_person', label: 'Ne correspond pas à une personne' },
        { value: 'nudity', label: 'Nudité' },
        { value: 'violence', label: 'Contenu violent' },
        { value: 'age', label: 'Âge (personne mineure)' },
        { value: 'other', label: 'Autre raison' },
      ],
    },
    profile: {
      title: 'Mon profil',
      loading: 'Chargement...',
      loggedOut: 'Connecte-toi avec Google pour voir ton profil.',
      googleBtn: 'Connexion Google',
      noPhoto: 'Aucune photo',
      verifiedBadge: '✓ Vérifiée',
      unverifiedBadge: 'Non vérifiée',
      unverifiedNotice:
        'Ta photo actuelle n’est pas vérifiée par selfie et n’apparaît pas encore dans les duels. Clique sur « Changer & vérifier ma photo » pour la valider en direct.',
      processing: 'Traitement en cours...',
      changePhoto: 'Changer & vérifier ma photo',
      addPhoto: 'Ajouter & vérifier ma photo',
      deletePhotoAria: 'Supprimer ma photo de profil',
      replaceHint: 'Vérification selfie requise · Remplacer ta photo réinitialise ton classement.',
      addHint: 'Un selfie en direct (jamais enregistré) confirme ton identité.',
      pseudoLabel: 'Pseudo',
      pseudoPlaceholder: 'Ton pseudo',
      ageLabel: 'Âge',
      agePlaceholder: 'Ton âge',
      iAm: 'Je suis',
      man: 'Homme',
      woman: 'Femme',
      duelCategory: 'Catégorie de duels',
      women: 'Femmes',
      men: 'Hommes',
      everyone: 'Tout le monde',
      prefHelp: {
        femme: 'Tu votes sur des duels de femmes, et seules des femmes votent sur ta photo.',
        homme: 'Tu votes sur des duels d’hommes, et seuls des hommes votent sur ta photo.',
        tous: 'Tu votes sur tous les duels, et tout le monde peut voter sur ta photo.',
      } as Record<string, string>,
      prefShort: {
        femme: 'femmes uniquement',
        homme: 'hommes uniquement',
        tous: 'tout le monde',
      } as Record<string, string>,
      publicProfile: '🌍 Profil public',
      anonProfile: '🔒 Profil anonyme',
      publicDesc: 'Les autres voient ton pseudo et ton âge pendant les duels.',
      anonDesc: 'Les autres ne voient ni ton pseudo ni ton âge, seulement ta photo.',
      toggleAria: 'Basculer entre profil public et anonyme',
      saving: 'Enregistrement...',
      save: 'Enregistrer',
      cancel: 'Annuler',
      duelsLabel: 'Duels',
      publicShort: 'Profil public',
      anonShort: 'Profil anonyme',
      editInfo: 'Modifier mes informations',
      voterReliabilityTitle: 'Ta fiabilité de votant',
      reliabilityAria: 'Explication de la fiabilité de votant',
      reliabilityHelp1Title: 'Votes sincères valorisés :',
      reliabilityHelp1Body:
        'plus tes choix en duels sont cohérents et réfléchis, plus ton vote a du poids. Les clics aléatoires ou trop rapides sont automatiquement neutralisés.',
      reliabilityHelp2Title: 'Donner avant de recevoir :',
      reliabilityHelp2Body: (q: number) =>
        `il faut voter sur au moins ${q} duels pour débloquer les statistiques de ta photo.`,
      reliabilityLabel: 'Fiabilité',
      duelsVoted: 'Duels votés',
      gdprTitle: 'Confidentialité & RGPD',
      gdprDesc: 'Efface définitivement ta photo, tes votes et ton compte.',
      deleteDataBtn: 'Supprimer mes données',
      photoModalReplaceTitle: '⚠️ Changer de photo ?',
      photoModalAddTitle: '📸 Ajouter & vérifier ta photo',
      photoModalReplaceDesc:
        'En changeant de photo, ton classement et ton historique de duels seront remis à zéro. Action définitive.',
      photoRulesTitle: 'Règles & Vérification',
      photoRule1: 'Un seul visage humain clairement visible.',
      photoRule2: 'Vérification obligatoire par selfie caméra en direct (jamais stocké).',
      photoRule3: 'Aucune nudité ni violence.',
      choosePhotoBtn: 'Choisir une photo',
      deletePhotoTitle: '🗑️ Supprimer ta photo ?',
      deletePhotoDesc:
        'Ta photo sera retirée des duels et son classement ainsi que son historique seront définitivement supprimés. Ton quota de votes effectués reste conservé.',
      deleting: 'Suppression...',
      deleteBtn: 'Supprimer',
      deleteAccountTitle: '⚠️ Effacer toutes tes données ?',
      deleteAccountDesc:
        'Ton compte, ta photo, ton classement et ton historique de duels seront définitivement effacés de notre base de données. Cette action est irréversible.',
      deleteAllBtn: 'Tout effacer',
      msgAgeInvalid: 'Tu dois avoir au moins 18 ans (âge entre 18 et 120).',
      msgPseudoRequired: 'Merci de choisir un pseudo.',
      msgGenderRequired: 'Merci d’indiquer si tu es un homme ou une femme.',
      msgSaveBlocked: 'Rien n’a été enregistré : profil introuvable ou modification bloquée.',
      msgProfileUpdated: 'Profil mis à jour.',
      msgImageType: 'Merci de choisir une image.',
      msgImageTooBigRaw: 'Image trop lourde (20 Mo maximum avant compression).',
      msgImageTooBigCompressed: 'Image encore trop lourde après compression (5 Mo maximum).',
      msgImagePrepFail: 'Impossible de préparer l’image. Essaie une autre photo.',
      msgUploadingVerified: 'Identité confirmée ! Envoi de ta photo vérifiée...',
      msgPhotoReplaced: 'Photo vérifiée et mise à jour ! Ton classement repart à zéro.',
      msgPhotoAdded: 'Photo vérifiée et ajoutée aux duels !',
      msgPhotoDeleted: 'Ta photo de profil a bien été supprimée.',
    },
    stats: {
      lockedTitle: '🔒 Statistiques verrouillées',
      duelsUnit: 'duels',
      giveBeforeReceive: 'Donner avant de recevoir :',
      lockedDesc: (rem: number) =>
        `vote encore sur ${rem} duel${rem > 1 ? 's' : ''} pour débloquer ton classement relatif (Top %) et tes statistiques.`,
      voteCta: (n: number, q: number) => `Voter en duels (${n}/${q})`,
      noPhotoPrompt: 'Ajoute une photo vérifiée par selfie pour entrer dans le classement.',
      unverifiedPrompt: 'Ta photo actuelle n’est pas encore vérifiée par selfie.',
      quotaDoneDesc: (n: number) =>
        `Quota débloqué (${n} duels votés) : dès que ta photo vérifiée reçoit des duels, ton classement apparaîtra ici.`,
      stabilizingTitle: '⏳ Score en cours de stabilisation',
      duelsReceived: (n: number, min: number) => `${n} / ${min} duels reçus`,
      stabilizingDesc: (min: number) =>
        `Ta photo démarre à égalité avec tout le monde. Dès qu’elle aura participé à ${min} duels, ton classement relatif clair (ex. Top 18 %) sera affiché ici.`,
      relativeRankLabel: 'Ton classement relatif',
      betterThan: (pct: number) => `Mieux que ${pct} % des utilisateurs`,
      waitingComparisons: 'Classement en attente de comparaisons',
      duels: 'Duels',
      wins: 'Victoires',
      stability: 'Stabilité',
      comparedTo: (n: number) => `Comparé à ${n} profils vérifiés dans ta tranche`,
      shareCardBtn: 'Partager ma carte',
    },
    share: {
      modalTitle: 'Partager mon classement',
      modalSubtitle: 'Image haute qualité avec QR code d’authentification en direct.',
      generating: 'Génération de la carte...',
      withPhoto: 'Avec photo',
      withoutPhoto: 'Sans photo',
      withPseudo: 'Avec pseudo',
      anonymousCard: 'Anonyme',
      shareBtn: 'Partager',
      downloadBtn: 'Télécharger PNG',
      copyVerifyLink: 'Copier le lien de vérification',
      downloaded: 'Image PNG téléchargée !',
      linkCopied: 'Lien de vérification copié !',
      shareText: (top: number, pct: number) =>
        `Je suis dans le Top ${top} % sur RateMe (mieux que ${pct} % des utilisateurs) !`,
    },
    verify: {
      loading: 'Vérification du score en cours...',
      notFoundTitle: 'Score introuvable ou expiré',
      notFoundDesc:
        'Ce certificat n’est plus valide : la photo a peut-être été supprimée ou n’est pas encore stabilisée.',
      authenticBadge: 'Score authentifié en direct par RateMe',
      anonymousProtected: 'Profil anonyme · Identité protégée',
      liveRankLabel: 'Classement officiel en temps réel',
      betterThan: (pct: number) => `Mieux que ${pct} % des utilisateurs`,
      duels: 'Duels',
      avgScore: 'Score /100',
      winRate: 'Victoires',
      stability: 'Stabilité',
      ctaPrompt: 'Envie de connaître ta propre place ?',
      ctaBtn: 'Découvrir mon rang sur RateMe →',
    },
    curve: {
      loading: 'Chargement de la courbe...',
      notEnough: (n: number, min: number) =>
        `La courbe apparaîtra dès que ${min} profils vérifiés seront classés (${n}/${min}).`,
      title: 'Position sur la courbe',
      summaryPrefix: 'mieux que',
      summarySuffix: 'des utilisateurs',
      you: 'Toi',
      start: 'Début',
      median: 'Médiane',
      top1: 'Top 1 %',
      hoverText: (top: number, pct: number) =>
        `Top ${top} % — mieux que ${pct} % des utilisateurs`,
      exploreHint: 'Glisse ton doigt sur la courbe pour explorer le classement',
    },
    selfie: {
      title: 'Vérification faciale en direct',
      subtitle: 'Prouve qu’il s’agit bien de toi avant de publier ta photo aux duels.',
      replacingWarn:
        '⚠️ Remplacer ta photo réinitialisera ton classement et ton historique de duels à zéro.',
      photoToPublish: 'Photo à publier',
      liveCamera: 'Caméra en direct',
      initOverlay: 'Initialisation IA & caméra...',
      cameraUnavailable: 'Caméra indisponible',
      loadingModels: 'Chargement de la vérification faciale locale...',
      readyFeedback: 'Place ton visage bien au centre et clique sur « Vérifier mon identité ».',
      cameraDenied:
        'Accès à la caméra refusé. Autorise la caméra dans ton navigateur pour vérifier ta photo.',
      noCameraSupport:
        'Ton navigateur ne permet pas l’accès à la caméra en direct. Utilise un navigateur récent en HTTPS.',
      analyzing: 'Analyse faciale en cours dans ton navigateur...',
      captureFail: 'Impossible de capturer une image de la caméra.',
      mismatch: (dist: string, threshold: number) =>
        `Les deux visages ne correspondent pas assez (distance ${dist}, seuil < ${threshold}). Essaie avec un meilleur éclairage ou une autre photo.`,
      tip: 'Astuce : enlève tes lunettes de soleil, regarde face caméra et évite le contre-jour.',
      gdprTitle: 'RGPD & Vie privée :',
      gdprBody:
        'le selfie en direct est comparé localement dans ton navigateur puis immédiatement supprimé de la mémoire. Aucun selfie n’est jamais envoyé ni stocké sur nos serveurs.',
      cancel: 'Annuler',
      verifyingBtn: 'Analyse en cours...',
      retryBtn: 'Réessayer le selfie',
      verifyBtn: 'Vérifier mon identité',
    },
    rules: {
      title: '💡 Comment ça marche ?',
      subtitle: 'Le fonctionnement de RateMe en toute transparence.',
      s1Title: '1. Le principe : le choix à l’instinct',
      s1Lead: 'Fiez-vous à votre première impression',
      s1Body:
        'Deux portraits s’affichent côte à côte : sélectionnez simplement la personne qui vous paraît la plus attirante selon vos propres critères esthétiques. Il n’y a pas de bonne ou de mauvaise réponse, uniquement votre ressenti spontané.',
      s1QuotaBold: 'Donner avant de recevoir :',
      s1QuotaText: 'votez sur 15 duels pour débloquer l’accès à vos propres statistiques.',
      s2Title: '2. Le classement : comment fonctionne l’algorithme ?',
      s2Lead: 'Un classement juste, calculé par comparaison',
      s2Intro:
        'Plutôt qu’une note arbitraire, notre système utilise un algorithme inspiré des classements d’échecs (Elo / Glicko-2) :',
      s2Items: [
        {
          bold: 'Tout le monde part sur un pied d’égalité :',
          text: 'Chaque nouvelle photo démarre avec le même score de base.',
        },
        {
          bold: 'Des points proportionnels :',
          text: 'Remporter un duel face à un profil très bien classé rapporte davantage de points que face à un profil moins plébiscité — et inversement en cas de défaite.',
        },
        {
          bold: 'Des votes sincères valorisés :',
          text: 'Plus vos choix sont cohérents et réfléchis, plus votre vote a du poids. Les clics aléatoires sont automatiquement neutralisés pour garantir des résultats fiables à chacun.',
        },
        {
          bold: 'Votre position en clair :',
          text: 'Une fois votre score stabilisé, nous le traduisons en un classement relatif clair (ex. : Top 18 % — mieux que 82 % des utilisateurs).',
        },
      ],
      s3Title: '3. Confidentialité & RGPD : vos photos vous appartiennent',
      s3Lead: 'Zéro compromis sur votre vie privée',
      s3Items: [
        {
          bold: 'Vérification faciale 100 % locale :',
          text: 'Le selfie de contrôle sert uniquement à confirmer que vous publiez bien votre propre photo. L’analyse se fait directement dans votre navigateur : votre selfie n’est jamais enregistré ni envoyé sur nos serveurs, il est supprimé instantanément après vérification.',
        },
        {
          bold: 'Contrôle total :',
          text: 'Vous pouvez supprimer votre photo et vos données à tout moment en un clic, entraînant leur effacement définitif de notre base de données.',
        },
        {
          bold: 'Usage strictement limité :',
          text: 'Vos photos ne sont jamais revendues, ni utilisées pour entraîner des intelligences artificielles externes ou diffusées hors de l’application.',
        },
      ],
      termsLink: 'Conditions d’utilisation & Confidentialité',
    },
  },
  en: {
    nav: {
      duels: 'Duels',
      profile: 'Profile',
      rules: 'How it works',
      signIn: 'Sign in',
      signOut: 'Sign out',
    },
    home: {
      headlineTop: 'Two portraits. One choice?',
      headlineAccent: 'You decide!',
      subtitle: 'One spontaneous tap. An honest ranking in return.',
      googleCta: 'Continue with Google',
      googleLoading: 'Redirecting to Google...',
      authError: 'Google sign-in failed or was cancelled. Please try again.',
      googleErrorPrefix: 'Google sign-in error:',
      reassuranceFree: 'Free',
      reassuranceAnon: 'Optional anonymity',
      reassuranceDelete: 'Privacy',
      previewA: 'Portrait A',
      previewB: 'Portrait B',
      steps: [
        {
          num: '1',
          title: 'Spontaneous choice',
          desc: 'Two portraits, one simple tap based on your first impression. Fast, effortless, and secure.',
        },
        {
          num: '2',
          title: 'Verified profiles · 100% private',
          desc: 'A quick live selfie verifies your photo right in your browser — never uploaded or stored.',
        },
        {
          num: '3',
          title: 'Your clear standing',
          desc: 'Get an easy-to-read relative ranking (e.g. Top 18%) based on a weighted consensus.',
        },
      ],
      privacyLine: 'Your photos belong to you. Never sold, permanently deleted anytime.',
      learnMore: 'How it works & privacy',
      termsLink: 'Terms of Use & Privacy Policy',
      loading: 'Loading...',
    },
    vote: {
      loading: 'Loading duels...',
      loggedOut: 'Sign in with Google to join duels.',
      googleBtn: 'Sign in with Google',
      needsPhotoTitle: 'Add your profile photo first',
      needsPhotoDesc:
        'To participate in duels and choose between two portraits, you must first add and verify your own profile photo.',
      needsPhotoVerifyDesc:
        'Your current photo is not selfie-verified yet. Verify it on your profile to access duels.',
      addPhotoBtn: 'Add my profile photo',
      needsProfileTitle: 'Complete your profile first',
      needsProfileDesc:
        'Set your gender, age, and preferences in your profile to access duels in your category.',
      completeProfileBtn: 'Complete my profile',
      retry: 'Try again',
      emptyTitle: 'No more duels right now',
      emptyDesc:
        'You have already judged all available verified duels in your category. Check back soon or view your ranking!',
      refresh: 'Refresh',
      myProfile: 'My profile',
      statsUnlocked: (n: number) => `🎉 Stats unlocked (${n} duels)`,
      statsProgress: (n: number, q: number) => `Stats: ${n} / ${q} duels`,
      reliability: 'Reliability',
      myRank: 'My rank',
      desktopHint: 'Trust your first impression · Tap a portrait or use',
      anonymous: 'Anonymous profile',
      yearsOld: 'y/o',
      verified: '✓ Verified',
      choose: 'Choose',
      consensusMatch: '✓ Majority',
      consensusMinority: '✦ Minority',
      consensusNeutral: '✓ Saved',
      zoomAria: 'Zoom photo',
      reportAria: 'Report this photo',
      spamToast: 'Too fast or repetitive clicks — vote neutralized',
      unlockedToast: '🎉 15 duels reached! Your stats are now unlocked.',
      loadError: 'Failed to load duels.',
      reportTitle: 'Report this photo',
      reportSubtitle: 'Why are you reporting this photo?',
      cancel: 'Cancel',
      sending: 'Sending...',
      reportBtn: 'Report',
      reportReasons: [
        { value: 'not_a_person', label: 'Does not show a real person' },
        { value: 'nudity', label: 'Nudity' },
        { value: 'violence', label: 'Violent content' },
        { value: 'age', label: 'Underage person' },
        { value: 'other', label: 'Other reason' },
      ],
    },
    profile: {
      title: 'My profile',
      loading: 'Loading...',
      loggedOut: 'Sign in with Google to view your profile.',
      googleBtn: 'Sign in with Google',
      noPhoto: 'No photo',
      verifiedBadge: '✓ Verified',
      unverifiedBadge: 'Unverified',
      unverifiedNotice:
        'Your current photo is not selfie-verified yet and does not appear in duels. Tap "Change & verify photo" to verify it live.',
      processing: 'Processing...',
      changePhoto: 'Change & verify photo',
      addPhoto: 'Add & verify photo',
      deletePhotoAria: 'Delete my profile photo',
      replaceHint: 'Live selfie check required · Replacing your photo resets your ranking.',
      addHint: 'A live selfie (never saved) confirms your identity.',
      pseudoLabel: 'Username',
      pseudoPlaceholder: 'Your username',
      ageLabel: 'Age',
      agePlaceholder: 'Your age',
      iAm: 'I am',
      man: 'Man',
      woman: 'Woman',
      duelCategory: 'Duel category',
      women: 'Women',
      men: 'Men',
      everyone: 'Everyone',
      prefHelp: {
        femme: 'You vote on women duels, and only women vote on your photo.',
        homme: 'You vote on men duels, and only men vote on your photo.',
        tous: 'You vote on all duels, and everyone can vote on your photo.',
      } as Record<string, string>,
      prefShort: {
        femme: 'women only',
        homme: 'men only',
        tous: 'everyone',
      } as Record<string, string>,
      publicProfile: '🌍 Public profile',
      anonProfile: '🔒 Anonymous profile',
      publicDesc: 'Others see your username and age during duels.',
      anonDesc: 'Others only see your photo — never your username or age.',
      toggleAria: 'Toggle public or anonymous profile',
      saving: 'Saving...',
      save: 'Save',
      cancel: 'Cancel',
      duelsLabel: 'Duels',
      publicShort: 'Public profile',
      anonShort: 'Anonymous profile',
      editInfo: 'Edit my info',
      voterReliabilityTitle: 'Your voter reliability',
      reliabilityAria: 'About voter reliability',
      reliabilityHelp1Title: 'Sincere votes rewarded:',
      reliabilityHelp1Body:
        'the more thoughtful and consistent your choices, the more weight your votes carry. Random or rushed clicks are automatically neutralized.',
      reliabilityHelp2Title: 'Give before receiving:',
      reliabilityHelp2Body: (q: number) =>
        `vote on at least ${q} duels to unlock your photo statistics.`,
      reliabilityLabel: 'Reliability',
      duelsVoted: 'Duels voted',
      gdprTitle: 'Privacy & GDPR',
      gdprDesc: 'Permanently erase your photo, votes, and account.',
      deleteDataBtn: 'Delete my data',
      photoModalReplaceTitle: '⚠️ Replace your photo?',
      photoModalAddTitle: '📸 Add & verify your photo',
      photoModalReplaceDesc:
        'Replacing your photo will permanently reset your ranking and duel history to zero.',
      photoRulesTitle: 'Photo Rules & Verification',
      photoRule1: 'A single clearly visible human face.',
      photoRule2: 'Mandatory live front-camera selfie verification (never stored).',
      photoRule3: 'No nudity or violence.',
      choosePhotoBtn: 'Choose a photo',
      deletePhotoTitle: '🗑️ Delete your photo?',
      deletePhotoDesc:
        'Your photo will be removed from duels and its ranking and history will be permanently deleted. Your cast vote quota is preserved.',
      deleting: 'Deleting...',
      deleteBtn: 'Delete',
      deleteAccountTitle: '⚠️ Erase all your data?',
      deleteAccountDesc:
        'Your account, photo, ranking, and duel history will be permanently erased from our database. This action cannot be undone.',
      deleteAllBtn: 'Erase everything',
      msgAgeInvalid: 'You must be at least 18 years old (age between 18 and 120).',
      msgPseudoRequired: 'Please choose a username.',
      msgGenderRequired: 'Please select whether you are a man or a woman.',
      msgSaveBlocked: 'Nothing was saved: profile not found or update blocked.',
      msgProfileUpdated: 'Profile updated.',
      msgImageType: 'Please select an image file.',
      msgImageTooBigRaw: 'Image is too large (20 MB max before compression).',
      msgImageTooBigCompressed: 'Image is still too large after compression (5 MB max).',
      msgImagePrepFail: 'Could not prepare this image. Please try another photo.',
      msgUploadingVerified: 'Identity confirmed! Uploading your verified photo...',
      msgPhotoReplaced: 'Photo verified and updated! Your ranking starts fresh.',
      msgPhotoAdded: 'Photo verified and added to duels!',
      msgPhotoDeleted: 'Your profile photo has been deleted.',
    },
    stats: {
      lockedTitle: '🔒 Stats locked',
      duelsUnit: 'duels',
      giveBeforeReceive: 'Give before you receive:',
      lockedDesc: (rem: number) =>
        `vote on ${rem} more duel${rem > 1 ? 's' : ''} to unlock your relative ranking (Top %) and statistics.`,
      voteCta: (n: number, q: number) => `Vote in duels (${n}/${q})`,
      noPhotoPrompt: 'Add a selfie-verified photo to enter the ranking.',
      unverifiedPrompt: 'Your current photo is not selfie-verified yet.',
      quotaDoneDesc: (n: number) =>
        `Quota reached (${n} duels voted): as soon as your verified photo receives duels, your ranking will appear here.`,
      stabilizingTitle: '⏳ Score stabilizing',
      duelsReceived: (n: number, min: number) => `${n} / ${min} duels received`,
      stabilizingDesc: (min: number) =>
        `Everyone starts on equal footing. Once your photo has completed ${min} duels, your clear relative ranking (e.g. Top 18%) will appear here.`,
      relativeRankLabel: 'Your relative ranking',
      betterThan: (pct: number) => `Higher than ${pct}% of users`,
      waitingComparisons: 'Waiting for more comparisons',
      duels: 'Duels',
      wins: 'Win rate',
      stability: 'Stability',
      comparedTo: (n: number) => `Compared with ${n} verified profiles in your bracket`,
      shareCardBtn: 'Share my card',
    },
    share: {
      modalTitle: 'Share my ranking',
      modalSubtitle: 'High-res PnL card with live score authentication QR code.',
      generating: 'Generating card...',
      withPhoto: 'With photo',
      withoutPhoto: 'No photo',
      withPseudo: 'Show name',
      anonymousCard: 'Anonymous',
      shareBtn: 'Share',
      downloadBtn: 'Download PNG',
      copyVerifyLink: 'Copy verification link',
      downloaded: 'PNG image downloaded!',
      linkCopied: 'Verification link copied!',
      shareText: (top: number, pct: number) =>
        `I’m in the Top ${top}% on RateMe (higher than ${pct}% of users)!`,
    },
    verify: {
      loading: 'Authenticating live score...',
      notFoundTitle: 'Score not found or expired',
      notFoundDesc:
        'This certificate is no longer valid: the photo may have been deleted or is not stabilized yet.',
      authenticBadge: 'Live score authenticated by RateMe',
      anonymousProtected: 'Anonymous profile · Identity protected',
      liveRankLabel: 'Official live ranking',
      betterThan: (pct: number) => `Higher than ${pct}% of users`,
      duels: 'Duels',
      avgScore: 'Score /100',
      winRate: 'Win rate',
      stability: 'Stability',
      ctaPrompt: 'Curious where you stand?',
      ctaBtn: 'Discover my rank on RateMe →',
    },
    curve: {
      loading: 'Loading curve...',
      notEnough: (n: number, min: number) =>
        `The curve will appear once ${min} verified profiles are ranked (${n}/${min}).`,
      title: 'Position on the curve',
      summaryPrefix: 'higher than',
      summarySuffix: 'of users',
      you: 'You',
      start: 'Start',
      median: 'Median',
      top1: 'Top 1%',
      hoverText: (top: number, pct: number) => `Top ${top}% — higher than ${pct}% of users`,
      exploreHint: 'Drag across the curve to explore rankings',
    },
    selfie: {
      title: 'Live face verification',
      subtitle: 'Confirm it is really you before publishing your photo to duels.',
      replacingWarn:
        '⚠️ Replacing your photo will reset your ranking and duel history to zero.',
      photoToPublish: 'Photo to publish',
      liveCamera: 'Live camera',
      initOverlay: 'Starting AI & camera...',
      cameraUnavailable: 'Camera unavailable',
      loadingModels: 'Loading local face verification...',
      readyFeedback: 'Center your face clearly and tap "Verify my identity".',
      cameraDenied:
        'Camera permission denied. Allow camera access in your browser to verify your photo.',
      noCameraSupport:
        'Your browser does not support live camera capture. Please use a modern HTTPS browser.',
      analyzing: 'Analyzing faces locally in your browser...',
      captureFail: 'Could not capture a camera frame.',
      mismatch: (dist: string, threshold: number) =>
        `Faces do not match closely enough (distance ${dist}, threshold < ${threshold}). Try better lighting or another photo.`,
      tip: 'Tip: remove sunglasses, face the camera directly, and avoid backlighting.',
      gdprTitle: 'Privacy & GDPR:',
      gdprBody:
        'the live selfie is compared locally in your browser and immediately erased from memory. No selfie is ever uploaded or stored on our servers.',
      cancel: 'Cancel',
      verifyingBtn: 'Analyzing...',
      retryBtn: 'Retry selfie',
      verifyBtn: 'Verify my identity',
    },
    rules: {
      title: '💡 How does it work?',
      subtitle: 'How RateMe works, with full transparency.',
      s1Title: '1. The principle: instinctive choice',
      s1Lead: 'Trust your first impression',
      s1Body:
        'Two portraits appear side by side: simply pick the person you find more attractive based on your own aesthetic criteria. There is no right or wrong answer — only your spontaneous impression.',
      s1QuotaBold: 'Give before you receive:',
      s1QuotaText: 'vote on 15 duels to unlock access to your own statistics.',
      s2Title: '2. Ranking: how does the algorithm work?',
      s2Lead: 'A fair ranking computed through comparisons',
      s2Intro:
        'Instead of an arbitrary score, our system uses an algorithm inspired by chess ratings (Elo / Glicko-2):',
      s2Items: [
        {
          bold: 'Everyone starts on equal footing:',
          text: 'Every new photo begins with the exact same baseline rating.',
        },
        {
          bold: 'Proportional points:',
          text: 'Winning a duel against a top-ranked profile earns more points than winning against a lower-ranked one — and vice versa for a loss.',
        },
        {
          bold: 'Sincere votes rewarded:',
          text: 'The more thoughtful and consistent your choices are, the more weight your vote carries. Random clicks are automatically neutralized to ensure reliable results for everyone.',
        },
        {
          bold: 'Your standing in plain sight:',
          text: 'Once your score stabilizes, we translate it into a clear relative ranking (e.g. Top 18% — higher than 82% of users).',
        },
      ],
      s3Title: '3. Privacy & GDPR: your photos belong to you',
      s3Lead: 'Zero compromise on your privacy',
      s3Items: [
        {
          bold: '100% local face verification:',
          text: 'The check selfie is only used to confirm you are uploading your own photo. Analysis runs directly in your browser: your selfie is never saved or sent to our servers, and is deleted immediately after verification.',
        },
        {
          bold: 'Full control:',
          text: 'You can delete your photo and all your data at any time in one click, permanently erasing them from our database.',
        },
        {
          bold: 'Strictly limited use:',
          text: 'Your photos are never sold, never used to train external AI models, and never shared outside the app.',
        },
      ],
      termsLink: 'Terms of Use & Privacy Policy',
    },
  },
};
