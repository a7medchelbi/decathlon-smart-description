# Fiche produit caméléon — Rapport de projet

**Nuit de l’Info 2026 · Défi Decathlon Digital « Description Produit Caméléon »**
Branche : `feat/futuristic-showroom` · Rapport rédigé le 4 décembre 2026

---

## 1. Introduction et objectif du défi

Le défi demande une fiche produit qui **s’adapte** : au produit affiché, au niveau de
l’utilisateur et à ses besoins d’accessibilité. Deux produits très différents sont
fournis dans le jeu de données officiel :

| Produit                                                           | Modèle  | Couleur     |
| ----------------------------------------------------------------- | ------- | ----------- |
| Chaussettes de sport hautes RS 100, lot de 3 (marque : DECATHLON) | 8795952 | blanc ultra |
| Vélo gravel SRAM Apex 1x12v, GRVL AF Beige (marque : VAN RYSEL)   | 8766974 | beige crème |

Notre réponse est une fiche « caméléon » présentée comme un **showroom numérique** :
même code, deux expériences distinctes (laboratoire textile pour les chaussettes,
atelier technique pour le vélo), des descriptions adaptées au niveau, et des outils
d’aide au choix.

Principe directeur : **le jeu de données officiel est la seule source de vérité**.
Aucune caractéristique, aucun prix, aucun avis ni aucune disponibilité n’est inventé ;
chaque valeur affichée porte un badge de provenance (donnée officielle, calcul,
explication générale ou information indisponible).

## 2. Fonctionnalités réalisées

**Mise en page caméléon**

- Thème, typographie, ordre et contenu des sections propres à chaque produit
  (`src/pages/experiences.ts`).
- Changement de produit par l’en-tête, avec paramètre d’URL `?produit=` et historique
  du navigateur ; transition animée en anneaux.

**Showroom produit**

- Photo officielle mise en scène en CSS 3D : anneaux orbitaux qui traversent le plan
  de la photo, reflet au sol, parallaxe à la souris, faisceau de balayage.
- Mode **Analyse** : repères numérotés sur la première photo, chacun relié à un point
  fort officiel du jeu de données (aucun repère sans donnée correspondante).
- Mode **Studio** (sans repères) et mode **Loupe** : zoom ×2 à ×4 sur la photo officielle
  en 2000 px (maille et renforts des chaussettes, composants du vélo).
- Repères techniques flottants issus des attributs officiels ; anneau de composition
  calculé à partir du texte officiel (79 % coton, 18 % polyester…).

**Aide au choix**

- Chaussettes : pointure → taille, calculateur de lots (prix proportionnel, aucune
  remise de quantité n’existant dans les données), durabilité, entretien, impact climat.
- Vélo : conseiller de taille (guide texte, schéma officiel, entrejambe) sans
  extrapolation, carte stack / reach et tableau de géométrie transcrits des images
  officielles, recommandations d’équipement tirées des phrases de la fiche, carnet
  d’entretien, garantie et réparabilité.
- Section « Sur le terrain » / « Pensées pour » : texte officiel « conçu pour », niveaux
  de pratique, sports référencés ; pour le vélo, charge maximale (110 kg), largeur et
  pression des pneus, conseil de stockage.

**Personnalisation et accessibilité**

- Descriptions **débutant / intermédiaire / expert**, chaque phrase citant ses sources.
- Lecture audio, taille du texte, contraste renforcé, lecture simplifiée, désactivation
  des effets 3D ; préférences mémorisées.

**Fonctionnalités préparées mais inactives** (voir § 8) : visionneuse 3D de modèles
générés, IA en direct, tri et résumé des avis.

## 3. Pile technique

| Domaine         | Choix                                                                   |
| --------------- | ----------------------------------------------------------------------- |
| Application     | React 19, TypeScript 6 (mode strict), Vite 8                            |
| Validation      | Zod 4 (schéma du JSON brut, réponses de l’IA)                           |
| Styles          | CSS Modules, variables CSS par expérience, CSS 3D                       |
| 3D (facultatif) | three.js 0.181 (GLTFLoader, OrbitControls), chargé à la demande         |
| IA              | SDK officiel `@anthropic-ai/sdk`, fonction serveur Vercel facultative   |
| Audio           | API Web Speech du navigateur (fr-FR)                                    |
| Qualité         | Vitest, Testing Library, axe-core, ESLint (strict + jsx-a11y), Prettier |

Aucun framework UI, routeur ni gestionnaire d’état externe : l’URL et `localStorage`
suffisent.

## 4. Architecture du système

```mermaid
flowchart LR
  subgraph Donnees["Données"]
    RAW["Jeu de données officiel<br/>src/data/raw/*.json"]
    ENR["Transcriptions des schémas<br/>src/data/enrichment/velo-charts.json"]
    GEN["Descriptions pré-générées<br/>src/data/generated/descriptions.json"]
  end

  subgraph Services["Services (src/services)"]
    CAT["catalog.ts<br/>chargement à la demande"]
    ZOD["Schéma Zod<br/>types/raw.ts"]
    NORM["normalize/*<br/>faits sourcés"]
    RULES["rules/*<br/>tailles, offres, compositions, conseils"]
    AI["ai/*<br/>fiche de faits, validateur, repli"]
  end

  subgraph Front["Interface React"]
    APP["App<br/>paramètre ?produit="]
    PAGE["ProductPage<br/>sections selon l'expérience"]
    SHOW["Showroom<br/>Analyse, Studio, Loupe"]
    VIEW["ModelViewer three.js<br/>(facultatif, chargé à la demande)"]
    PREF["Préférences<br/>localStorage"]
  end

  API["api/personalize.ts<br/>fonction Vercel facultative<br/>clé côté serveur"]

  RAW --> CAT --> ZOD --> NORM
  ENR --> NORM
  NORM --> RULES --> PAGE
  NORM --> AI
  GEN --> AI --> PAGE
  APP --> PAGE --> SHOW -.-> VIEW
  PREF --> PAGE
  AI -.->|"requête facultative"| API
  API -.->|"réponse revalidée"| AI
```

Points clés :

- Chaque fichier de données est un **chunk séparé**, chargé uniquement quand le produit
  est affiché. three.js forme lui aussi des chunks séparés, jamais téléchargés tant
  qu’aucun modèle n’est déclaré.
- La normalisation transforme le JSON brut en un modèle de domaine où chaque valeur est
  un `Fact` (valeur + source) ou une information explicitement indisponible. Les
  conflits du jeu de données (par exemple poids 10,5 kg contre 10,88 kg) sont conservés
  et affichés dans « Transparence des données ».
- Les composants ne contiennent aucune donnée produit : tout passe par les services.

## 5. Parcours utilisateur principal

```mermaid
flowchart TD
  A["Arrivée sur la fiche<br/>chaussettes par défaut"] --> B{"Choix du produit<br/>en-tête"}
  B -->|Chaussettes| C1["Laboratoire textile"]
  B -->|Vélo gravel| C2["Atelier technique<br/>transition en anneaux"]
  C1 --> D["Exploration du showroom<br/>Analyse, Studio, Loupe, repères"]
  C2 --> D
  D --> E["Personnalisation<br/>niveau, audio, taille du texte, contraste"]
  E --> F{"Aide au choix"}
  F -->|Chaussettes| G1["Pointure vers taille<br/>nombre de lots"]
  F -->|Vélo| G2["Taille et entrejambe<br/>carte stack / reach<br/>équipement et atelier"]
  G1 --> H["Informations d'achat<br/>prix, taille choisie,<br/>disponibilité au relevé du 16/11/2026"]
  G2 --> H
```

La taille choisie dans un conseiller est synchronisée avec l’encart d’achat et, pour le
vélo, avec la colonne mise en évidence dans le tableau de géométrie et la carte stack /
reach. Les prix et stocks sont présentés comme un **instantané** daté, jamais comme des
données en temps réel ; le nombre de magasins est un décompte des codes magasins du jeu
de données, sans adresse ni stock par magasin.

## 6. Traitement des données et personnalisation par IA

```mermaid
flowchart LR
  RAW["JSON officiel"] --> V{"Validation Zod"}
  V -->|invalide| ERR["Écran d'erreur explicite"]
  V -->|valide| N["Normalisation<br/>faits sourcés, conflits"]
  N --> FS["Fiche de faits<br/>identifiants de faits"]
  FS --> PRE["Textes pré-générés<br/>par niveau"]
  PRE --> CHK{"Validateur<br/>faits cités existants,<br/>chiffres présents dans les faits,<br/>pas de prix ni stock"}
  CHK -->|conforme| OK["Affichage<br/>phrase par phrase avec sources"]
  CHK -->|rejeté| FB["Texte de repli<br/>composé depuis les faits"]
  FB --> OK
  FS -.->|"bouton Reformuler en direct"| LIVE["api/personalize<br/>(non activée)"]
  LIVE -.->|réponse| CHK
```

- **Descriptions par niveau.** Les textes ont été rédigés le 3 décembre 2026 par
  Claude (Anthropic), via Claude Code, uniquement à partir de la fiche de faits. Ils
  sont **revalidés à chaque affichage** : chaque phrase doit citer des faits existants,
  chaque nombre doit figurer dans les faits cités, et les superlatifs non sourcés, prix
  et stocks sont refusés. En cas d’échec, un texte factuel de repli est composé
  automatiquement.
- **IA en direct (facultative, non activée).** La fonction serveur `api/personalize.ts`
  appelle Claude avec une sortie structurée ; la clé reste côté serveur. Elle n’est pas
  déployée : sans clé, elle répond 503 (404 en développement local) et l’interface
  l’indique clairement en conservant le texte vérifié. Toute réponse future serait
  revalidée côté client avant affichage.
- **Avis.** Le jeu de données ne contient que la note moyenne et le nombre d’avis, pas
  leur texte. Le moteur de tri et de résumé des avis existe et est testé, mais reste
  **désactivé** : aucun avis ni résumé n’est inventé.

### Visionneuse 3D (architecture facultative)

```mermaid
flowchart LR
  M["Manifeste<br/>showroom/models.ts<br/>(vide aujourd'hui)"] --> Q{"Modèle déclaré<br/>pour ce produit ?"}
  Q -->|non| P["Modes photo uniquement<br/>Analyse, Studio, Loupe"]
  Q -->|oui| B["Bouton 3D (IA)"]
  B --> L["React.lazy<br/>import dynamique de three.js"]
  L --> G["GLTFLoader<br/>fichier GLB dans public/models"]
  G --> R["Rendu three.js<br/>lumières, ombre, cadrage automatique"]
  R --> I["Interaction OrbitControls<br/>rotation, zoom, pincement"]
  G -->|échec| E["Message de repli<br/>photos officielles disponibles"]
  R --> T["Mention obligatoire :<br/>modèle généré par IA, approximatif"]
```

La chaîne complète a été vérifiée dans le navigateur avec un cube de test neutre, retiré
ensuite. **Aucun modèle 3D de produit n’est intégré** : la génération avec Meshy
(multi-image vers 3D à partir de photos officielles du même SKU et de la même couleur,
environ 30 crédits par modèle) n’a pas pu être lancée faute de session Meshy disponible
dans l’environnement de développement. Le manifeste est donc vide et le mode 3D n’apparaît
pas.

## 7. Accessibilité et responsive design

- HTML sémantique (titres hiérarchisés, régions étiquetées, `fieldset` / `legend`),
  lien d’évitement, navigation complète au clavier et focus visible.
- Barre d’affichage : trois tailles de texte, contraste renforcé (surfaces pleines, sans
  effets), lecture simplifiée, bouton « Effets 3D » ; préférences conservées.
- Lecture audio de la description (synthèse vocale du navigateur, découpée en phrases).
- `prefers-reduced-motion` respecté : la scène reste composée mais ne bouge plus.
- Contrastes calculés pour les deux thèmes (texte principal ≥ 14:1 sur fond).
- Mise en page à trois colonnes sur grand écran, deux sur tablette, une sur mobile ;
  barre d’outils défilante sur téléphone ; repères tactiles de 44 px ; loupe utilisable
  au toucher et par boutons.

## 8. Tests, résultats et limites

**Vérifications du 4 décembre 2026**

| Contrôle              | Résultat                                                                                                                     |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Tests (Vitest)        | **145 tests réussis**, 24 fichiers de test                                                                                   |
| Audits axe-core       | inclus dans 4 fichiers de test, aucune violation                                                                             |
| TypeScript (`tsc -b`) | aucune erreur                                                                                                                |
| ESLint                | aucune erreur                                                                                                                |
| Prettier              | conforme                                                                                                                     |
| Build de production   | réussi                                                                                                                       |
| Navigateur (Chrome)   | bureau 1440 px, tablette 820 px, mobile 390 px : aucune erreur console, aucune requête en échec, aucun défilement horizontal |

Les tests couvrent les analyseurs de texte, la normalisation, les règles de taille et
d’offre, le validateur d’IA, la synchronisation des fiches de faits, les sommes de
contrôle du jeu de données brut, et les composants principaux (showroom, loupe,
conseillers, préférences).

**Limites actuelles**

- **Modèles 3D** : architecture prête, aucun modèle de produit généré ni intégré.
- **IA en direct** : implémentée, non déployée ni activée ; les textes affichés sont les
  textes pré-générés vérifiés ou le repli factuel.
- **Avis** : texte absent du jeu de données, donc ni résumé sémantique ni tri.
- **Sources externes** : les pages decathlon.fr refusant les requêtes automatisées, rien
  n’a été vérifié hors du jeu de données.
- **Seconde Vie et atelier** : conditions de reprise et réservation absentes des
  données ; signalées comme indisponibles.
- **Repères visuels** : positionnés à la main sur la première photo de chaque produit.
- **Marque** : la fiche indique DECATHLON pour les chaussettes (la description mentionne
  Artengo) ; l’interface reprend le jeu de données tel quel.

## 9. Conclusion

Le prototype démontre qu’une même base de code peut produire deux expériences produit
réellement différentes, plus immersives qu’une fiche classique, sans jamais sacrifier
l’exactitude : chaque information est sourcée, chaque texte généré est vérifié, et les
fonctionnalités dépendant de données ou de services absents sont désactivées de façon
explicite plutôt que simulées. Les prochaines étapes naturelles sont la génération et la
revue des modèles 3D, l’activation de l’IA en direct sur le déploiement, et
l’intégration du texte des avis si Decathlon le met à disposition.
