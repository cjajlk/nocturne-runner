# Nocturne Runner

[▶ Jouer à Nocturne Runner](https://cjajlk.github.io/nocturne-runner/) · [CJAJLK Games](https://cjajlk.github.io/cjajlkGames-V2-test/v2/)

Traversez la cité néon sur trois voies. Le **Circuit de minuit** est un parcours sans fin qui alterne quatre quartiers, avec leurs décors, leurs pièges et leurs signaux. Le but : améliorer votre distance et votre score.

## Commandes

- PC : **← / →** pour changer de voie, **↑ / Espace** pour sauter, **↓** pour glisser, **Échap** pour mettre en pause. Touches **1 à 4** pour les bonus, **B** pour la propulsion.
- Mobile : gestes et boutons à l’écran. La course demande un navigateur avec l’accélération 3D disponible.
- Le **Lexique** décrit les gestes, les pièges et les bonus sans afficher les astuces en pleine course.

## Progression

L’inventaire permet de préparer les bonus : aimant, planche, Surge et propulsion aérienne. L’atelier, les compagnons, les missions et les mots de la cité complètent la progression. Les fragments sont propres au jeu ; les CJ restent gérés par le Hub.

Le pseudo du Hub est indiqué à l’accueil. Le temps actif est transmis à **Mes aventures**. Les records et l’inventaire restent stockés dans le navigateur. La musique peut être réglée dans les options.

## Développement

Servez le dépôt en HTTP et ouvrez `index.html`. Tests : `npm install`, `npx playwright install chromium`, puis `npm test`. La variable `NOCTURNE_CHROME` permet d’utiliser Chrome déjà installé.

[V1-STATUS.md](V1-STATUS.md) documente la version de travail antérieure au Circuit de minuit.
