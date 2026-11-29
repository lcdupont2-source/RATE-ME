// PAGE REGLES : principe, algorithme Elo / Glicko-2 et confidentialite RGPD
export default function RulesPage() {
  return (
    <div className="max-w-2xl mx-auto py-6 sm:py-10 px-4 text-slate-100 space-y-6 sm:space-y-8">
      <header className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-white">💡 Comment ça marche ?</h1>
        <p className="text-slate-400 text-sm">
          Le fonctionnement de RateMe en toute transparence.
        </p>
      </header>

      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
        <h2 className="text-xl font-semibold text-indigo-400">
          1. Le principe : le choix à l&apos;instinct
        </h2>
        <p className="text-sm font-semibold text-white">
          Fiez-vous à votre première impression
        </p>
        <p className="text-slate-300 leading-relaxed text-sm">
          Deux portraits s&apos;affichent côte à côte : sélectionnez simplement la personne qui vous
          paraît la plus attirante selon vos propres critères esthétiques. Il n&apos;y a pas de
          bonne ou de mauvaise réponse, uniquement votre ressenti spontané.
        </p>
        <div className="bg-indigo-950/50 border border-indigo-800/60 rounded-xl p-3.5 text-sm text-indigo-200">
          <strong className="text-white">Donner avant de recevoir :</strong> votez sur{' '}
          <strong className="text-white">15 duels</strong> pour débloquer l&apos;accès à vos
          propres statistiques.
        </div>
      </section>

      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-indigo-400">
            2. Le classement : comment fonctionne l&apos;algorithme ?
          </h2>
          <p className="text-sm font-semibold text-white mt-2">
            Un classement juste, calculé par comparaison
          </p>
          <p className="text-slate-300 leading-relaxed text-sm mt-1">
            Plutôt qu&apos;une note arbitraire, notre système utilise un algorithme inspiré des
            classements d&apos;échecs (Elo / Glicko-2) :
          </p>
        </div>

        <ul className="space-y-3 text-sm text-slate-300 leading-relaxed">
          <li>
            <strong className="text-white">Tout le monde part sur un pied d&apos;égalité :</strong>{' '}
            Chaque nouvelle photo démarre avec le même score de base.
          </li>
          <li>
            <strong className="text-white">Des points proportionnels :</strong> Remporter un duel
            face à un profil très bien classé rapporte davantage de points que face à un profil
            moins plébiscité — et inversement en cas de défaite.
          </li>
          <li>
            <strong className="text-white">Des votes sincères valorisés :</strong> Plus vos choix
            sont cohérents et réfléchis, plus votre vote a du poids. Les clics aléatoires sont
            automatiquement neutralisés pour garantir des résultats fiables à chacun.
          </li>
          <li>
            <strong className="text-white">Votre position en clair :</strong> Une fois votre score
            stabilisé, nous le traduisons en un classement relatif clair (ex. :{' '}
            <span className="text-emerald-300 font-medium">
              Top 18 % — mieux que 82 % des utilisateurs
            </span>
            ).
          </li>
        </ul>
      </section>

      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-indigo-400">
            3. Confidentialité &amp; RGPD : vos photos vous appartiennent
          </h2>
          <p className="text-sm font-semibold text-emerald-300 mt-2">
            Zéro compromis sur votre vie privée
          </p>
        </div>

        <ul className="space-y-3 text-sm text-slate-300 leading-relaxed">
          <li>
            <strong className="text-white">Vérification faciale 100 % locale :</strong> Le selfie
            de contrôle sert uniquement à confirmer que vous publiez bien votre propre photo.
            L&apos;analyse se fait directement dans votre navigateur : votre selfie n&apos;est
            jamais enregistré ni envoyé sur nos serveurs, il est supprimé instantanément après
            vérification.
          </li>
          <li>
            <strong className="text-white">Contrôle total :</strong> Vous pouvez supprimer votre
            photo et vos données à tout moment en un clic, entraînant leur effacement définitif de
            notre base de données.
          </li>
          <li>
            <strong className="text-white">Usage strictement limité :</strong> Vos photos ne sont
            jamais revendues, ni utilisées pour entraîner des intelligences artificielles externes
            ou diffusées hors de l&apos;application.
          </li>
        </ul>
      </section>
    </div>
  );
}
