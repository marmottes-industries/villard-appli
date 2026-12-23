/**
 * Signature de release, posée par un config plugin.
 *
 * `android/` est régénéré par `expo prebuild` à chaque build : une
 * `signingConfig` écrite à la main dans `android/app/build.gradle` y serait
 * perdue. Le plugin l'injecte à chaque prebuild et lit ses valeurs dans
 * l'environnement :
 *
 *   MARMOTTES_RELEASE_STORE_FILE      chemin absolu du keystore
 *   MARMOTTES_RELEASE_STORE_PASSWORD  mot de passe (keystore et clé)
 *   MARMOTTES_RELEASE_KEY_ALIAS       alias de la clé
 *
 * Sans ces valeurs, la release retombe sur la clé de debug, pour que
 * `npx expo run:android --variant release` marche sans secret. Un APK signé
 * ainsi ne doit jamais être publié : le workflow de release compare l'empreinte
 * du certificat avant de publier.
 */

const { withAppBuildGradle } = require('expo/config-plugins');

const SIGNING_CONFIG = `
        release {
            def marmottesStore = System.getenv('MARMOTTES_RELEASE_STORE_FILE')
            if (marmottesStore) {
                storeFile file(marmottesStore)
                storePassword System.getenv('MARMOTTES_RELEASE_STORE_PASSWORD')
                keyAlias System.getenv('MARMOTTES_RELEASE_KEY_ALIAS')
                keyPassword System.getenv('MARMOTTES_RELEASE_STORE_PASSWORD')
            }
        }`;

const SIGNING_CONFIGS_BLOCK = /(signingConfigs\s*\{)/;

// Le gabarit pose `signingConfig signingConfigs.debug` dans les types `debug`
// et `release` : on ne remplace que celui de `release`.
const RELEASE_BUILD_TYPE =
  /(buildTypes\s*\{[\s\S]*?\n\s*release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/;

function patchBuildGradle(gradle) {
  if (gradle.includes('MARMOTTES_RELEASE_STORE_FILE')) {
    return gradle;
  }

  if (!SIGNING_CONFIGS_BLOCK.test(gradle) || !RELEASE_BUILD_TYPE.test(gradle)) {
    throw new Error(
      "with-release-signing : android/app/build.gradle n'a pas la forme attendue. Le gabarit React Native a changé, le plugin doit être adapté.",
    );
  }

  return gradle
    .replace(
      RELEASE_BUILD_TYPE,
      '$1signingConfig signingConfigs.release.storeFile != null ? signingConfigs.release : signingConfigs.debug',
    )
    .replace(SIGNING_CONFIGS_BLOCK, `$1${SIGNING_CONFIG}`);
}

module.exports = (config) =>
  withAppBuildGradle(config, (modConfig) => {
    modConfig.modResults.contents = patchBuildGradle(modConfig.modResults.contents);
    return modConfig;
  });
