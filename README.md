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
