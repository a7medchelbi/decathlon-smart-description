# Guide de démonstration (5 minutes)

Lancer : `npm install && npm run dev`, puis ouvrir l'URL affichée.

## 1. Deux produits, deux expériences (niveau 1)

1. Page d'accueil = chaussettes : laboratoire textile bleu nuit (cyan et violet),
   vitrine 3D de la photo officielle avec repères, parcours court
   (taille → lots → durabilité). Modes **Analyse**, **Studio** et **Loupe**.
2. Cliquer **Vélo gravel** dans l'en-tête (transition en anneaux) : atelier
   graphite et relief montagneux, carte stack / reach, autre ordre
   de sections (taille → géométrie → équipement → atelier). Même code, données
   différentes.
3. Cliquer un **i** à côté d'une valeur : source exacte (chemin JSON, calcul…).
   Tout en bas, **Transparence des données** liste les conflits détectés
   (ex. poids 10,5 kg vs 10,88 kg).

## 2. Intelligence produit (niveau 2)

- **Vélo, Trouver ma taille** : saisir `176` cm → taille **M**, avec l'avis de
  chaque source ; cliquer **Choisir la taille M** : la colonne M est mise en
  évidence dans la géométrie et la taille est sélectionnée dans l'encart
  d'achat. Saisir `210` → pas d'extrapolation, essai en magasin conseillé.
- **Vélo, Équiper mon vélo** : cocher _Tubeless_ ou _Bikepacking_ → seules les
  recommandations appuyées par une phrase de la fiche, citée.
- **Vélo, Atelier** : routine d'entretien, garantie, standards de pièces.
- **Chaussettes** : pointure `42` → **39/42** et couleurs disponibles ;
  **Combien de paires ?** → `+` pour calculer paires, total et prix par paire.

## 3. IA contextuelle (niveau 4)

- Section **Description selon votre niveau** : niveau suggéré par la fiche
  (« confirmé » → Intermédiaire). Passer à **Débutant** puis **Expert** : même
  données, discours adapté. Le **i** de chaque phrase montre les faits cités.
- **Reformuler en direct (IA)** : sans clé API, message clair et le texte
  vérifié reste affiché (repli validé). Avec `ANTHROPIC_API_KEY` sur Vercel,
  la reformulation passe par le vérificateur avant affichage.
- Section **Avis** : note et nombre d'avis uniquement, et explication honnête
  (pas de texte d'avis dans les données, donc pas de faux résumé).

## 4. Accessibilité (niveau 3)

Barre **Affichage et accessibilité** sous l'en-tête :

- **A+ / A++** : agrandit tout le texte (unités rem).
- **Contraste renforcé** : couleurs plus contrastées sur les deux thèmes.
- **Lecture simplifiée** : une colonne, texte débutant, l'essentiel (prix,
  tailles, entretien, garantie), bouton **Écouter** (synthèse vocale fr-FR).
- Clavier : `Tab` depuis le haut → lien « Aller au contenu », focus visible
  partout, `Échap` ferme les bulles de source.
- Les préférences sont mémorisées au rechargement.

## Vérifications

`npm run format:check && npm run lint && npm run typecheck && npm test && npm run build`
