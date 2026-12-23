# Publier une release Android

Ce projet est distribué sous forme d'**APK Android** attachée à une *release*
GitHub. Tout est automatisé par le workflow [`.github/workflows/release-android.yml`](../.github/workflows/release-android.yml).

## Comment ça marche

| Déclencheur | Résultat |
| --- | --- |
| Push d'un tag `vX.Y.Z` | Build de l'APK **+ création d'une release GitHub** avec l'APK et les notes du CHANGELOG |
| Lancement manuel (*workflow_dispatch*) | Build de l'APK seul, disponible en **artifact** du run (pour tester sans publier) |

Le workflow, sur un runner `ubuntu-latest` :

1. installe les dépendances **sans les `devDependencies`** (`npm ci --omit=dev`) ;
2. génère le projet natif Android (`npx expo prebuild`) ;
3. restaure le keystore de release depuis les secrets GitHub ;
4. injecte `versionName` (depuis le tag) et `versionCode` (numéro de run) ;
5. construit `assembleRelease` avec les options de taille (voir ci-dessous) ;
6. vérifie que l'APK est signé par la bonne clé ;
7. publie la release avec l'APK `les-marmottes-X.Y.Z.apk`.

## Options de taille de l'APK

Le dossier `android/` étant régénéré par `prebuild` à chaque run, ces réglages
ne sont pas commités : ils sont passés en `-P` sur la ligne `gradlew` du
workflow. Le projet local garde donc la configuration par défaut (les quatre
ABI, pas de minification), ce qui reste pratique pour développer sur émulateur.

| Propriété | Effet |
| --- | --- |
| `reactNativeArchitectures=arm64-v8a` | Une seule ABI au lieu de quatre. Retire les bibliothèques `x86`/`x86_64` (émulateurs) et `armeabi-v7a` (ARM 32 bits, téléphones d'avant ~2015). C'est le plus gros levier : ~63 Mo. |
| `android.enableMinifyInReleaseBuilds=true` | Active R8 sur les classes. |
| `android.enableShrinkResourcesInReleaseBuilds=true` | Retire les ressources non référencées (nécessite R8). |
| `android.enableBundleCompression=true` | Compresse le bundle JS dans l'APK. |
| `expo.gif.enabled=false` | Retire le décodeur GIF de Fresco — l'app n'affiche aucun GIF. |

`npm ci --omit=dev` complète le dispositif : `expo-dev-client` est une
`devDependency`, donc l'autolinking ne l'embarque plus dans la release. Il
apportait le dev-launcher, son scanner QR ML Kit (`libbarhopper_v3.so`, 4,7 Mo
par ABI) et ses polices.

> **Si un crash apparaît uniquement en release**, R8 est le premier suspect :
> il supprime du code atteint par réflexion. Ajoutez la règle `-keep`
> correspondante — mais `android/app/proguard-rules.pro` étant régénéré par
> `prebuild`, elle doit passer par le config plugin
> [`expo-build-properties`](https://docs.expo.dev/versions/v54.0.0/sdk/build-properties/)
> (`android.extraProguardRules`) pour survivre.

## Étapes pour publier une nouvelle version

1. **Bumper la version** dans `app.json` (`expo.version`) **et** `package.json`
   (`version`). Gardez les deux synchronisés.
2. **Mettre à jour le `CHANGELOG.md`** : renommez la section `## [Non publié]`
   en `## [X.Y.Z] - AAAA-MM-JJ`, et recréez une section `## [Non publié]` vide
   au-dessus. Mettez à jour les liens de comparaison en bas du fichier.
3. **Commiter** :
   ```bash
   git commit -am "chore(release): X.Y.Z"
   ```
4. **Taguer et pousser** :
   ```bash
   git tag vX.Y.Z
   git push origin main --tags
   ```
5. Suivez le run dans l'onglet **Actions**. La release apparaît dans
   **Releases** une fois le build terminé (~5–10 min).

## Signature de l'APK

L'APK est signé par une clé privée, absente du dépôt. Android refuse une mise à
jour signée par une autre clé : **perdre le keystore ou son mot de passe oblige
tous les utilisateurs à désinstaller l'app.** Gardez-en une sauvegarde hors de
votre machine.

| Nom (GitHub Actions) | Type | Contenu |
| --- | --- | --- |
| `ANDROID_KEYSTORE_BASE64` | Secret | Keystore encodé en base64 |
| `ANDROID_KEYSTORE_PASSWORD` | Secret | Mot de passe du keystore et de la clé |
| `RELEASE_CERT_SHA256` | Variable | Empreinte attendue du certificat |

`scripts/setup-release-key.sh` crée la clé et renseigne ces trois valeurs. À
lancer une seule fois.

Le config plugin `plugins/with-release-signing.js` branche la clé sur le build.
Le workflow compare ensuite l'empreinte de l'APK à `RELEASE_CERT_SHA256` et
échoue si elle diffère.

La même empreinte doit figurer dans `public/.well-known/assetlinks.json` du dépôt
`villard-front`, sinon les liens vers le site ne s'ouvrent plus dans l'app.

## Configurer l'URL de l'API du build (optionnel)

Par défaut, le build utilise l'`EXPO_PUBLIC_API_URL` du `.env` commité. Pour
surcharger sans toucher au dépôt, définissez une **variable de dépôt** GitHub
(*Settings → Secrets and variables → Actions → Variables*) nommée
`EXPO_PUBLIC_API_URL`. Le workflow l'utilisera si elle est présente.

## Build local (optionnel)

Pour produire une APK en local sans CI :

```bash
npm prune --omit=dev          # exclut expo-dev-client, comme en CI
npx expo prebuild --platform android --no-install
# Sans ces trois variables, l'APK est signé par la clé de debug.
export MARMOTTES_RELEASE_STORE_FILE="$HOME/.keystores/marmottes/marmottes-release.jks"
export MARMOTTES_RELEASE_KEY_ALIAS=marmottes-release
read -rs MARMOTTES_RELEASE_STORE_PASSWORD && export MARMOTTES_RELEASE_STORE_PASSWORD
cd android && ./gradlew assembleRelease \
  -PreactNativeArchitectures=arm64-v8a \
  -Pandroid.enableMinifyInReleaseBuilds=true \
  -Pandroid.enableShrinkResourcesInReleaseBuilds=true \
  -Pandroid.enableBundleCompression=true \
  -Pexpo.gif.enabled=false
# APK : android/app/build/outputs/apk/release/app-release.apk
# Puis `npm install` pour restaurer les devDependencies.
```
