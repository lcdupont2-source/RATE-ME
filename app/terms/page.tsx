// CONDITIONS D'UTILISATION & POLITIQUE DE CONFIDENTIALITE (Droit belge & RGPD — FR/EN)
'use client';

import Link from 'next/link';
import { useLanguage } from '@/lib/i18n';

const SUPPORT_EMAIL = 'rate.me.assistance01@gmail.com';

type TermsSection = {
  title: string;
  paragraphs?: string[];
  bullets?: { bold: string; text: string }[];
};

type TermsCopy = {
  title: string;
  updated: string;
  intro: string;
  sections: TermsSection[];
  contactTitle: string;
  contactBody: string;
  apdNote: string;
  backHome: string;
  backRules: string;
};

const CONTENT: Record<'fr' | 'en', TermsCopy> = {
  fr: {
    title: 'Conditions d’utilisation & Confidentialité',
    updated: 'Dernière mise à jour : décembre 2026 · Droit belge & RGPD (UE)',
    intro:
      'En créant un compte ou en utilisant RateMe, vous acceptez les présentes Conditions Générales d’Utilisation (CGU) ainsi que notre Politique de confidentialité conforme au RGPD et à la législation belge.',
    sections: [
      {
        title: '1. Éditeur & Objet du service',
        paragraphs: [
          'RateMe est un projet indépendant non commercial basé en Belgique proposant une plateforme de comparaison de portraits par duels anonymes (A vs B) et de classement statistique relatif basé sur un consensus pondéré.',
          'Le service est fourni gratuitement et à titre purement ludique et informatif. Les résultats reflètent uniquement les choix spontanés des participants à un instant donné et ne constituent en aucun cas un jugement objectif absolu ni un avis professionnel.',
        ],
      },
      {
        title: '2. Accès au service & Âge minimum (18+)',
        paragraphs: [
          'L’accès et l’inscription sur RateMe sont strictement réservés aux personnes physiques majeures âgées d’au moins 18 ans. En créant un compte, vous certifiez avoir au moins 18 ans révolus.',
          'Tout compte suspecté d’appartenir à un mineur ou comportant une photo d’une personne mineure sera immédiatement supprimé sans préavis.',
        ],
      },
      {
        title: '3. Compte, Photo de profil & Droit à l’image',
        bullets: [
          {
            bold: 'Authenticité obligatoire :',
            text: 'vous devez publier uniquement une photo récente et réelle de vous-même, sur laquelle vous êtes la seule personne identifiable.',
          },
          {
            bold: 'Droit à l’image et propriété :',
            text: 'vous conservez l’intégralité de vos droits sur votre photo. En la publiant, vous accordez à RateMe une licence gratuite, non exclusive et révocable à tout moment, strictement limitée à son affichage dans les duels et, uniquement si vous activez le mode « Profil public », sur votre page de vérification par QR code.',
          },
          {
            bold: 'Révocation immédiate :',
            text: 'la suppression de votre photo ou de votre compte depuis l’onglet Profil met immédiatement fin à cette autorisation et efface le fichier de nos serveurs.',
          },
        ],
      },
      {
        title: '4. Vérification par selfie (Zéro stockage biométrique)',
        paragraphs: [
          'Afin de lutter contre les faux profils et l’usurpation d’identité, une vérification faciale par selfie en direct est demandée avant la publication d’une photo.',
          'Ce traitement s’effectue exclusivement en local dans votre navigateur. Le selfie en direct et les mesures mathématiques temporaires ne sont jamais envoyés, transmis ni stockés sur nos serveurs, et sont immédiatement effacés de la mémoire de votre appareil dès la fin de la vérification.',
        ],
      },
      {
        title: '5. Comportements et contenus interdits',
        bullets: [
          {
            bold: 'Contenus prohibés :',
            text: 'photos de tiers sans autorisation (usurpation d’identité), contenus impliquant des mineurs, nudité ou contenu sexuellement explicite, violence, propos haineux, harcèlement, publicité ou images générées par IA / fortement truquées.',
          },
          {
            bold: 'Intégrité des votes :',
            text: 'toute tentative de manipulation (bots, scripts automatisés, votes aléatoires répétés, multi-comptes) est interdite et peut entraîner la neutralisation des votes ou la suspension définitive du compte.',
          },
          {
            bold: 'Signalement & Modération :',
            text: 'un bouton de signalement est disponible sur chaque portrait. Nous nous réservons le droit de retirer tout contenu ou de suspendre tout compte ne respectant pas ces règles, sans préavis.',
          },
        ],
      },
      {
        title: '6. Politique de confidentialité (RGPD & Loi belge)',
        paragraphs: [
          'RateMe traite vos données personnelles dans le respect du Règlement Général sur la Protection des Données (Règlement UE 2016/679 — RGPD) et de la loi belge du 30 juillet 2018 relative à la protection des personnes physiques à l’égard des traitements de données à caractère personnel.',
        ],
        bullets: [
          {
            bold: 'Données traitées :',
            text: 'adresse e-mail Google (authentification uniquement, jamais affichée publiquement), pseudo, âge, genre, catégorie de duels choisie, statut public/anonyme, photo de profil compressée, historique statistique des duels et indice de fiabilité.',
          },
          {
            bold: 'Bases légales :',
            text: 'exécution des présentes CGU pour le fonctionnement de votre compte (art. 6.1.b RGPD) et votre consentement explicite lors de la publication de votre photo et de la vérification locale par selfie (art. 6.1.a RGPD).',
          },
          {
            bold: 'Sous-traitants techniques :',
            text: 'Supabase (authentification, base de données et stockage des photos), Vercel (hébergement de l’application) et Google (connexion Google Sign-In). Vos données ne sont jamais vendues ni partagées à des fins publicitaires.',
          },
          {
            bold: 'Cookies & stockage local :',
            text: 'uniquement des cookies techniques strictement nécessaires à la session de connexion et le stockage local du navigateur (langue FR/EN et thème Jour/Nuit). Aucun cookie publicitaire ni traceur marketing.',
          },
          {
            bold: 'Conservation & Suppression :',
            text: 'vos données sont conservées tant que votre compte reste actif. Vous pouvez supprimer votre photo ou l’intégralité de votre compte en un clic depuis votre Profil (effacement définitif et immédiat), ou par simple e-mail à notre assistance.',
          },
        ],
      },
      {
        title: '7. Vos droits RGPD',
        paragraphs: [
          'Conformément au RGPD, vous disposez d’un droit d’accès, de rectification, d’effacement (« droit à l’oubli »), de limitation du traitement, de portabilité de vos données et de retrait de votre consentement à tout moment.',
          'Pour exercer vos droits ou signaler un abus (notamment une usurpation d’identité), contactez-nous par e-mail. Vous disposez également du droit d’introduire une réclamation auprès de l’Autorité de Protection des Données (APD) en Belgique.',
        ],
      },
      {
        title: '8. Responsabilité, Disponibilité & Droit applicable',
        paragraphs: [
          'Le service est fourni « en l’état ». RateMe s’efforce d’assurer son bon fonctionnement et sa sécurité, sans pouvoir garantir une disponibilité ininterrompue ou l’absence totale d’erreurs techniques. RateMe ne saurait être tenu responsable des dommages indirects résultant de l’utilisation du service ou du partage public de vos résultats par vos soins (carte PnL / lien QR).',
          'Les présentes conditions peuvent être mises à jour afin de refléter les évolutions du service ou de la législation. Elles sont régies par le droit belge ; tout litige relève des juridictions belges compétentes, sans préjudice des dispositions impératives protectrices applicables dans votre pays de résidence au sein de l’Union européenne.',
        ],
      },
    ],
    contactTitle: 'Assistance & Contact (RGPD / Signalement)',
    contactBody:
      'Pour toute question, demande de suppression ou signalement d’abus, écrivez-nous à :',
    apdNote:
      'Autorité de contrôle (Belgique) : Autorité de Protection des Données (APD), Rue de la Presse 35, 1000 Bruxelles — autoriteprotectiondonnees.be',
    backHome: 'Retour à l’accueil',
    backRules: 'Voir les règles',
  },
  en: {
    title: 'Terms of Use & Privacy Policy',
    updated: 'Last updated: December 2026 · Belgian Law & EU GDPR',
    intro:
      'By creating an account or using RateMe, you agree to these Terms of Use and our Privacy Policy, drafted in compliance with the EU General Data Protection Regulation (GDPR) and Belgian law.',
    sections: [
      {
        title: '1. Publisher & Purpose of the Service',
        paragraphs: [
          'RateMe is an independent, non-commercial project based in Belgium offering a portrait comparison platform through anonymous duels (A vs B) and relative statistical rankings based on a weighted consensus.',
          'The service is provided free of charge for entertainment and informational purposes only. Rankings solely reflect the spontaneous choices of participants at a given time and do not constitute an objective or professional assessment.',
        ],
      },
      {
        title: '2. Eligibility & Minimum Age (18+)',
        paragraphs: [
          'Access to and registration on RateMe are strictly restricted to adults aged 18 or older. By creating an account, you confirm that you are at least 18 years old.',
          'Any account suspected of belonging to a minor, or displaying a photo of a minor, will be immediately removed without notice.',
        ],
      },
      {
        title: '3. Account, Profile Photo & Image Rights',
        bullets: [
          {
            bold: 'Mandatory authenticity:',
            text: 'you may only upload a recent, real photograph of yourself in which you are the sole identifiable person.',
          },
          {
            bold: 'Ownership & limited license:',
            text: 'you retain full ownership of your photo. By uploading it, you grant RateMe a free, non-exclusive license — revocable at any time — strictly limited to displaying it in duels and, only if you enable "Public profile", on your QR verification page.',
          },
          {
            bold: 'Instant revocation:',
            text: 'deleting your photo or account from the Profile tab immediately revokes this license and permanently deletes the file from our servers.',
          },
        ],
      },
      {
        title: '4. Live Selfie Verification (Zero Biometric Storage)',
        paragraphs: [
          'To prevent fake profiles and impersonation, a live selfie check is required before publishing a profile photo.',
          'This verification runs exclusively inside your browser. Your live selfie and temporary facial descriptors are never uploaded, transmitted, or stored on our servers, and are immediately cleared from your device memory once the check completes.',
        ],
      },
      {
        title: '5. Prohibited Conduct & Content',
        bullets: [
          {
            bold: 'Prohibited content:',
            text: 'photos of third parties without consent (impersonation), content involving minors, nudity or sexually explicit material, violence, hate speech, harassment, advertising, or AI-generated / heavily altered images.',
          },
          {
            bold: 'Voting integrity:',
            text: 'any attempt to manipulate rankings (bots, automated scripts, repetitive spam voting, multi-accounting) is prohibited and may result in vote neutralization or permanent account suspension.',
          },
          {
            bold: 'Reporting & moderation:',
            text: 'a report button is available on every portrait. We reserve the right to remove any content or suspend any account that violates these rules without prior notice.',
          },
        ],
      },
      {
        title: '6. Privacy Policy (GDPR & Belgian Law)',
        paragraphs: [
          'RateMe processes personal data in compliance with the EU General Data Protection Regulation (Regulation (EU) 2016/679 — GDPR) and the Belgian Act of 30 July 2018 on the protection of natural persons with regard to the processing of personal data.',
        ],
        bullets: [
          {
            bold: 'Data collected:',
            text: 'Google email address (authentication only, never displayed publicly), username, age, gender, duel category preference, public/anonymous status, compressed profile photo, duel statistics, and voter reliability score.',
          },
          {
            bold: 'Legal bases:',
            text: 'performance of these Terms to operate your account (Art. 6(1)(b) GDPR) and your explicit consent when uploading your photo and running the local selfie check (Art. 6(1)(a) GDPR).',
          },
          {
            bold: 'Technical processors:',
            text: 'Supabase (authentication, database, and photo storage), Vercel (application hosting), and Google (Google Sign-In). Your data is never sold or shared for advertising purposes.',
          },
          {
            bold: 'Cookies & local storage:',
            text: 'strictly necessary session authentication cookies and browser local storage for UI preferences (FR/EN language and Dark/Light theme) only. No advertising or third-party tracking cookies.',
          },
          {
            bold: 'Retention & deletion:',
            text: 'your data is kept only while your account remains active. You may delete your photo or your entire account in one click from your Profile (immediate permanent erasure), or by emailing our support.',
          },
        ],
      },
      {
        title: '7. Your GDPR Rights',
        paragraphs: [
          'Under the GDPR, you have the right to access, rectify, erase ("right to be forgotten"), restrict processing, request portability of your data, and withdraw consent at any time.',
          'To exercise your rights or report abuse (including impersonation), please contact us by email. You also have the right to lodge a complaint with the Belgian Data Protection Authority (APD / GBA).',
        ],
      },
      {
        title: '8. Liability, Availability & Governing Law',
        paragraphs: [
          'The service is provided "as is". While we strive to keep RateMe reliable and secure, we cannot guarantee uninterrupted availability or error-free operation. RateMe is not liable for indirect damages resulting from the use of the service or from your own public sharing of your results (share card / QR link).',
          'These Terms may be updated from time to time. They are governed by Belgian law, and any dispute shall be submitted to the competent courts of Belgium, without prejudice to mandatory consumer protection rules in your EU country of residence.',
        ],
      },
    ],
    contactTitle: 'Support & Contact (GDPR / Reports)',
    contactBody:
      'For any question, data deletion request, or abuse report, please contact us at:',
    apdNote:
      'Supervisory authority (Belgium): Data Protection Authority (APD / GBA), Rue de la Presse 35, 1000 Brussels — autoriteprotectiondonnees.be',
    backHome: 'Back to home',
    backRules: 'View rules',
  },
};

export default function TermsPage() {
  const { locale } = useLanguage();
  const c = CONTENT[locale];

  return (
    <main className="max-w-2xl mx-auto py-6 sm:py-10 px-4 space-y-5 sm:space-y-6 w-full">
      <header className="text-center space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold theme-heading">{c.title}</h1>
        <p className="theme-muted text-xs sm:text-sm">{c.updated}</p>
      </header>

      <div className="theme-callout rounded-2xl p-4 sm:p-5 text-xs sm:text-sm leading-relaxed">
        {c.intro}
      </div>

      {c.sections.map((section) => (
        <section key={section.title} className="surface-card rounded-2xl p-5 sm:p-6 space-y-3">
          <h2 className="text-base sm:text-lg font-semibold theme-accent-text">{section.title}</h2>

          {section.paragraphs?.map((paragraph) => (
            <p key={paragraph} className="theme-body leading-relaxed text-xs sm:text-sm">
              {paragraph}
            </p>
          ))}

          {section.bullets && (
            <ul className="space-y-2.5 text-xs sm:text-sm theme-body leading-relaxed">
              {section.bullets.map((item) => (
                <li key={item.bold}>
                  <strong className="theme-heading">{item.bold}</strong> {item.text}
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}

      <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-2.5">
        <h2 className="text-base sm:text-lg font-semibold theme-accent-text">{c.contactTitle}</h2>
        <p className="theme-body text-xs sm:text-sm leading-relaxed">
          {c.contactBody}{' '}
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="font-semibold theme-heading underline underline-offset-2 hover:opacity-75 transition"
          >
            {SUPPORT_EMAIL}
          </a>
        </p>
        <p className="theme-subtle text-[11px] leading-relaxed">{c.apdNote}</p>
      </section>

      <footer className="pt-2 pb-4 flex items-center justify-center gap-4 text-xs theme-muted">
        <Link href="/rules" className="hover:opacity-100 underline underline-offset-2 transition">
          {c.backRules}
        </Link>
        <span aria-hidden="true">·</span>
        <Link href="/" className="hover:opacity-100 underline underline-offset-2 transition">
          {c.backHome}
        </Link>
      </footer>
    </main>
  );
}
