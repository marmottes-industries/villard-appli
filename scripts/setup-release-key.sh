#!/usr/bin/env bash
# Crée la clé de signature de release et l'enregistre dans GitHub Actions.
# À lancer une seule fois, dans un terminal : le mot de passe est demandé au
# clavier et n'est jamais affiché ni écrit sur disque.
#
# Relancer le script est sans danger : il réutilise le keystore existant et
# refuse de remplacer une clé déjà enregistrée par une autre.
set -euo pipefail

REPO="marmottes-industries/villard-appli"
KEY_ALIAS="marmottes-release"
KEYSTORE="${MARMOTTES_KEYSTORE:-$HOME/.keystores/marmottes/marmottes-release.jks}"

for tool in keytool gh base64; do
  command -v "$tool" >/dev/null || { echo "Outil manquant : $tool" >&2; exit 1; }
done
gh auth status >/dev/null 2>&1 || { echo "Connecte-toi d'abord : gh auth login" >&2; exit 1; }

read -rsp "Mot de passe du keystore (16 caractères minimum) : " STORE_PASSWORD; echo
if [ "${#STORE_PASSWORD}" -lt 16 ]; then
  echo "Mot de passe trop court." >&2
  exit 1
fi
export STORE_PASSWORD

if [ -f "$KEYSTORE" ]; then
  echo "Keystore existant réutilisé : $KEYSTORE"
else
  read -rsp "Confirme le mot de passe : " confirmation; echo
  [ "$STORE_PASSWORD" = "$confirmation" ] || { echo "Les mots de passe diffèrent." >&2; exit 1; }
  (umask 077; mkdir -p "$(dirname "$KEYSTORE")")
  keytool -genkeypair -storetype PKCS12 -keystore "$KEYSTORE" -alias "$KEY_ALIAS" \
    -keyalg RSA -keysize 4096 -validity 10000 \
    -dname "CN=Les Marmottes, O=Marmottes Industries, C=FR" \
    -storepass:env STORE_PASSWORD
  chmod 600 "$KEYSTORE"
fi

# `-J-Duser.language=en` : la sortie de keytool est traduite selon la locale.
fingerprint="$(keytool -J-Duser.language=en -list -v -keystore "$KEYSTORE" \
  -alias "$KEY_ALIAS" -storepass:env STORE_PASSWORD | awk '/SHA256:/ { print $2 }')" || fingerprint=""
[ -n "$fingerprint" ] || { echo "Empreinte illisible : mauvais mot de passe ?" >&2; exit 1; }

registered="$(gh variable list --repo "$REPO" --json name,value \
  --jq '.[] | select(.name == "RELEASE_CERT_SHA256") | .value')"
if [ -n "$registered" ] && [ "$registered" != "$fingerprint" ]; then
  echo "Une autre clé est déjà enregistrée ($registered). Rien n'a été modifié." >&2
  exit 1
fi

base64 < "$KEYSTORE" | tr -d '\n' | gh secret set ANDROID_KEYSTORE_BASE64 --repo "$REPO"
printf '%s' "$STORE_PASSWORD" | gh secret set ANDROID_KEYSTORE_PASSWORD --repo "$REPO"
gh variable set RELEASE_CERT_SHA256 --repo "$REPO" --body "$fingerprint"

cat <<MSG

Clé enregistrée.
  Keystore  : $KEYSTORE
  Empreinte : $fingerprint

Sauvegarde maintenant le keystore ET son mot de passe hors de cette machine.
Sans eux, plus aucune mise à jour ne pourra s'installer par-dessus l'app.
MSG
