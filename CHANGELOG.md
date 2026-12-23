# Changelog

Toutes les modifications notables de **Les Marmottes** sont documentées dans ce fichier.

Le format est basé sur [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/),
et ce projet suit le [Semantic Versioning](https://semver.org/lang/fr/).

## [Non publié]

## [2.4.0] - 2026-12-23

### Nécessite

- **Désinstaller l'app avant d'installer cette version** : Android refuse une mise à jour signée par une autre clé.
  Les données sont sur le serveur, il suffit de se reconnecter.

### Sécurité

- **L'APK est signé par une clé privée propre à l'app.** Les versions précédentes utilisaient la clé de debug
  du gabarit React Native, publique : n'importe qui pouvait signer une fausse mise à jour.

## [2.3.0] - 2026-09-15

### Ajouté

- **Photos sur les notes et les travaux** : jusqu'à 10 par élément, depuis la galerie ou l'appareil photo. Ajouts et
  retraits restent en attente jusqu'à « Enregistrer » : fermer la modale n'envoie rien. Les miniatures des cartes
  ouvrent une visionneuse plein écran.
- Sur iOS, les photos HEIC sont converties en JPEG au moment du choix (le serveur ne lit pas le HEIC).
- Si une photo échoue, la note ou le travail reste enregistré et un bandeau le signale.
- La modale de note affiche désormais l'état d'envoi et les erreurs d'enregistrement.

### Nécessite

- **Nouveau build natif** : `expo-image-picker` est un module natif, pas de mise à jour OTA possible.
- API avec `/api/images` (villard-api, prochaine version).

## [2.2.0]

### Modifié

- **Poids de l'APK divisé par ~4.** Quatre causes cumulées, corrigées ensemble :
  - l'APK embarquait les quatre ABI (`x86`, `x86_64`, `armeabi-v7a`, `arm64-v8a`) soit 85 Mo
    de bibliothèques natives. La release ne construit plus que `arm64-v8a` — tout téléphone
    Android depuis ~2015. Les émulateurs x86 restent utilisables en développement local ;
  - `expo-dev-client` était autolinké dans la release et y embarquait le dev-launcher, son
    scanner QR ML Kit (`libbarhopper_v3.so`, 4,7 Mo par ABI) et ses polices. Il passe en
    `devDependencies` et la CI installe avec `--omit=dev` ;
  - R8 était désactivé : 40 Mo de `classes*.dex` non minifiés. La release active désormais
    la minification et le retrait des ressources inutilisées ;
  - le bundle JS était stocké non compressé dans l'APK.
- `Icon` importe `Feather` et `MaterialCommunityIcons` depuis leurs modules respectifs plutôt
  que depuis l'index `@expo/vector-icons`. L'index réexporte les ~15 familles, ce qui faisait
  embarquer 3,6 Mo de `.ttf` au lieu de 1,3 Mo. Aucun changement visuel.

### Retiré

- Dépendances déclarées mais jamais importées : `expo-image`, `expo-haptics`,
  `expo-web-browser`, `expo-symbols`, `react-native-reanimated`, `react-native-worklets`.
- Images résiduelles du template Expo (`react-logo*.png`, `partial-react-logo.png`).

## [2.1.0] - 2026-08-12

### Ajouté

- **Gestion des pièces** : chaque logement peut contenir plusieurs pièces, avec gestion de l'inventaire par pièce.

## [2.0.0] - 2026-08-11

### Ajouté

- **Multi-logements** : l'application gère plusieurs logements. Le logement actif est
  mémorisé sur l'appareil et pilote planning, inventaire, courses, notes, travaux et météo.
- **Sélecteur de logement** accessible depuis la pastille utilisateur, masqué quand on
  n'est membre que d'un seul logement — son nom remplace alors le libellé figé.
- **État vide « aucun logement »** dans tous les onglets, sans aucun appel réseau.
- **Couleur d'accent par logement** : tout ce qui était teinté en vert sapin suit désormais le logement actif —
  bouton primaire, onglet actif, chips et segments sélectionnés, cases à cocher, indicateurs de chargement,
  icônes météo, sélecteurs de date, carte « À propos », pastille de travail « En cours ». La couleur se choisit
  depuis le front web ; l'appli la lit.
- `useStatusMeta()` — `STATUS_META` avec l'état actif teinté par le logement. Les quatre autres états gardent leur
  code couleur sémantique.
- **Pastille de couleur** dans le sélecteur de logement, pour distinguer les logements d'un coup d'œil.

### Modifié

- L'accent n'est plus une constante du thème : il se lit avec `useAccent()`. La constante statique reste le repli
  tant qu'aucun logement n'est actif — c'est le cas de l'écran de connexion et du splash d'hydratation, qui gardent
  volontairement le vert.
- Les entrées de `StyleSheet` teintées (`chipOn`, `segOn`, `checkboxOn`, `dayStay`…) disparaissent au profit de
  surcharges inline : `StyleSheet.create` est évalué au chargement du module, il ne peut pas porter une couleur
  qui dépend du logement.
- Les lectures métier envoient `?property=` et les créations le champ `property`.
- **Météo** : les points suivis sont désormais `main` (le logement) et `secondary`
  (point d'altitude optionnel) ; un logement sans point secondaire n'en affiche qu'un.

## [1.3.0] - 2026-06-22

### Added

- **Planning** : Ajout d'un widget météo avec la météo sur deux prochaines semaines. A villard et Côte 2000.
- **Réservations** : Prévisualisation de la météo lors de la création d'une réservation si disponible.
- **Inventaire** : tri alphabétique des articles dans l'inventaire et la liste de courses.

## [1.1.2] - 2026-06-12

### Fix

- **Checklist course** assure la cohérence du `previous` state dans les mises à jour de l'inventaire et du magasin de courses.

## [1.1.1] - 2026-06-11

### Fix

- **Lien associatif pour android** : lien associatif pour l'application Android.

## [1.1.0] - 2026-06-11

### Ajouté

- **Push notifications** : notifications de rappel pour l'inventaire et les courses en fin de séjour.
- **setup eas et firebase pour le dev** : configuration des services de notifications push.

## [1.0.0] - 2026-06-10

Première version publique, distribuée en APK Android via les _releases_ GitHub.

### Ajouté

- **Authentification** : connexion par identifiant / mot de passe (JWT + refresh
  token), rafraîchissement transparent du jeton à l'expiration et déconnexion.
- **Planning** : création, consultation et gestion des séjours / occupations de
  l'appartement, avec filtrage et tri.
- **Inventaire** : suivi du matériel et des stocks (CRUD complet, catégories).
- **Courses** : liste de courses partagée (ajout, édition, suppression d'articles).
- **Notes** : notes partagées entre les membres de la famille.
- **Travaux** : suivi des travaux et tâches (filtres, tri, CRUD).
- **À propos** : écran d'information affichant l'utilisateur connecté et la
  version installée de l'application.
- **Vérification de version** : l'app interroge l'API au démarrage et invite à
  mettre à jour (suggérée ou forcée) quand une nouvelle version est disponible.
- **Distribution Android** : workflow GitHub Actions qui construit et publie
  automatiquement l'APK sur une _release_ à chaque tag `v*`.

### Notes

- Application pensée pour un usage familial privé. Seul **Android** est ciblé
  pour la distribution ; iOS n'est pas publié.
- L'app est un client léger de l'API `villard-api` (Symfony + API Platform 4).
  L'URL de l'API est lue depuis `EXPO_PUBLIC_API_URL` au moment du build.

[Non publié]: https://github.com/marmottes-industries/villard-appli/compare/v2.4.0...HEAD
[2.4.0]: https://github.com/marmottes-industries/villard-appli/compare/v2.3.0...v2.4.0
[2.3.0]: https://github.com/marmottes-industries/villard-appli/compare/v2.2.0...v2.3.0
[2.2.0]: https://github.com/marmottes-industries/villard-appli/compare/v2.1.0...v2.2.0
[2.1.0]: https://github.com/marmottes-industries/villard-appli/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/marmottes-industries/villard-appli/compare/v1.3.0...v2.0.0
[1.3.0]: https://github.com/marmottes-industries/villard-appli/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/marmottes-industries/villard-appli/compare/v1.1.2...v1.2.0
[1.1.2]: https://github.com/marmottes-industries/villard-appli/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/marmottes-industries/villard-appli/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/marmottes-industries/villard-appli/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/marmottes-industries/villard-appli/releases/tag/v1.0.0
