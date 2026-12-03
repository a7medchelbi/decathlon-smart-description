# Description produit caméléon — Decathlon Smart Description

Projet pour le défi **Decathlon Digital** de la **Nuit de l'Info 2026** :
une fiche produit dont l'interface, le contenu et les fonctionnalités s'adaptent
au produit affiché (chaussettes du quotidien / vélo gravel technique), au niveau
de l'utilisateur et à ses besoins d'accessibilité.

- Défi : https://www.nuitdelinfo.com/defis/01a1d3ab-7a58-7620-8e3b-b460b643ae18
- Données officielles : https://github.com/Weamix/nuit_info_2026_decathlon_smart_description
  (copie non modifiée dans `src/data/raw/`, voir `SOURCE.md`)

## Prérequis

- Node.js ≥ 22.12

## Démarrage

```bash
npm install
npm run dev
```

## Scripts

| Commande            | Rôle                                                      |
| ------------------- | --------------------------------------------------------- |
| `npm run dev`       | Serveur de développement                                  |
| `npm run build`     | Vérification des types puis build de production (`dist/`) |
| `npm run preview`   | Prévisualisation du build                                 |
| `npm run typecheck` | Vérification TypeScript                                   |
| `npm run lint`      | ESLint (TypeScript strict + accessibilité)                |
| `npm test`          | Tests (Vitest, Testing Library, axe-core)                 |
| `npm run format`    | Formatage Prettier                                        |

## Intégrité des données

Aucune information produit n'est inventée. Chaque valeur affichée indique sa
source : jeu de données officiel, calcul, source officielle externe (URL et date),
explication générale, ou information indisponible.

## Fonctionnalités

- **Mise en page caméléon** (niveau 1) : thème, structure et ordre des sections
  différents pour les chaussettes et pour le vélo (`src/pages/experiences.ts`).
- **Intelligence produit** (niveau 2) : conseiller de taille vélo (guide texte,
  schéma officiel et entrejambe, sans extrapolation), tableau de géométrie
  transcrit des images officielles du jeu de données, recommandations
  d'équipement tirées des phrases de la fiche, carnet d'entretien et de
  réparabilité. Chaussettes : pointure → taille, calcul de lots et prix par
  paire, durabilité et impact climat.
- **Accessibilité** (niveau 3) : taille du texte, contraste renforcé, lecture
  simplifiée, écoute audio (synthèse vocale du navigateur, fr-FR), navigation
  clavier, préférences mémorisées.
- **IA contextuelle** (niveau 4) : description débutant / intermédiaire /
  expert. Chaque phrase cite ses faits ; un vérificateur rejette tout chiffre
  absent des faits cités, les superlatifs non sourcés, les prix et le stock.
  Les textes pré-générés sont vérifiés à l'exécution ; sinon, un texte factuel
  de secours est affiché.

Guide de démonstration : [DEMO.md](DEMO.md).

## IA en direct (facultatif)

La fonction Vercel `api/personalize.ts` reformule la description avec
Claude (`claude-opus-5-5`) via le SDK officiel, **côté serveur uniquement**.
Pour l'activer, définir la variable d'environnement `ANTHROPIC_API_KEY` dans
le projet Vercel. Sans clé, l'endpoint répond 503 et la fiche garde le texte
vérifié. La réponse est revalidée côté client avant affichage.

Après un changement des données ou de `src/services/ai/factSheet.ts`, régénérer
la copie serveur des fiches de faits :

```bash
UPDATE_FACT_SHEETS=1 npx vitest run src/services/ai/factSheets.sync.test.ts
```

## Déploiement (Vercel)

Projet Vite détecté automatiquement (build `npm run build`, sortie `dist/`,
fonctions dans `api/`). Depuis le dossier du projet : `npx vercel` puis
`npx vercel --prod` (connexion au compte Vercel requise).

## Limites connues

- Les pages decathlon.fr refusent les requêtes automatisées : aucune donnée
  externe n'a pu être vérifiée. Tout provient du jeu de données officiel.
- Le jeu de données ne contient pas le texte des avis : seuls la note moyenne et
  le nombre d'avis sont affichés ; le tri et le résumé des avis sont
  implémentés et testés mais inactifs.
- Conditions de reprise Seconde Vie et réservation d'atelier : non disponibles
  dans les données, signalées comme telles.
- Prix et stocks : instantané du 16 novembre 2026, jamais présentés comme en
  temps réel.
