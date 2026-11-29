// PAGE REGLES : Duels Glicko-2, Fiabilite, Quota 15 duels, Google OAuth et Verification Selfie
export default function RulesPage() {
  return (
    <div className="max-w-2xl mx-auto py-10 px-4 text-slate-100">
      <h1 className="text-3xl font-bold mb-3 text-center text-white">
        💡 Comment ça marche ?
      </h1>
      <p className="text-center text-slate-300 mb-10 leading-relaxed">
        Découvrez comment les duels Glicko-2, la fiabilité des votants et la vérification faciale
        locale garantissent un classement juste et authentique.
      </p>

      <section className="mb-8">
        <h2 className="text-xl font-semibold mb-3 text-indigo-400">
          1. Duels A vs B &amp; Algorithme Glicko-2
        </h2>
        <p className="text-slate-200 leading-relaxed">
          Plutôt que de donner une note arbitraire, vous comparez deux photos vérifiées de la même
          catégorie côte à côte. Chaque duel met à jour le classement{' '}
          <strong className="text-white">Glicko-2</strong> des deux profils (note de départ 1500,
          indice d&apos;incertitude et volatilité), puis convertit dynamiquement votre score en note
          normalisée sur 100 et en percentile (<strong className="text-white">Top %</strong>).
        </p>
      </section>

      <section className="mb-8">
        <h2 className="text-xl font-semibold mb-3 text-indigo-400">
          2. Score de Fiabilité &amp; Quota de 15 Duels
        </h2>
        <ul className="list-disc list-inside text-slate-200 space-y-2">
          <li>
            <strong className="text-white">Déblocage des statistiques :</strong> vous devez voter
            sur au moins <strong className="text-white">15 duels</strong> pour débloquer votre note
            normalisée, votre Top % et votre courbe de classement.
          </li>
          <li>
            <strong className="text-white">Fiabilité pondérée :</strong> des votes cohérents avec le
            consensus augmentent votre poids de vote (jusqu&apos;à 2×). Les clics aléatoires ou
            incohérents font baisser votre influence.
          </li>
        </ul>
      </section>

      <section className="mb-8">
        <h2 className="text-xl font-semibold mb-3 text-indigo-400">
          3. Vérification Faciale par Selfie en Direct (RGPD)
        </h2>
        <p className="text-slate-200 leading-relaxed">
          Avant de publier une photo aux duels, un selfie instantané via votre caméra frontale est
          comparé localement dans votre navigateur à la photo choisie. Si les deux visages
          correspondent, votre photo obtient le badge <strong className="text-white">✓ Vérifiée</strong>.
          Le selfie de contrôle n&apos;est <strong className="text-white">jamais envoyé ni stocké</strong>{' '}
          sur nos serveurs : il est effacé de la mémoire dès la vérification terminée.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-3 text-indigo-400">
          4. Les Règles du Jeu
        </h2>
        <ul className="text-slate-200 space-y-3">
          <li>
            🛡️ <span className="font-semibold text-white">Connexion Google exclusive :</span> un
            compte authentifié limite les bots et les doublons.
          </li>
          <li>
            🚫 <span className="font-semibold text-white">Pas d&apos;auto-vote :</span> impossible
            de voter sur votre propre photo.
          </li>
          <li>
            ☝️ <span className="font-semibold text-white">Un seul vote par paire :</span> chaque
            duel entre deux profils ne peut être jugé qu&apos;une seule fois.
          </li>
          <li>
            🤝 <span className="font-semibold text-white">Respect &amp; Bienveillance :</span>{' '}
            toute photo inappropriée peut être signalée directement pendant un duel.
          </li>
        </ul>
      </section>
    </div>
  );
}
