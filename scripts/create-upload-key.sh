#!/usr/bin/env bash
# Creates Ebbly's Play upload key on YOUR computer and stores it as GitHub Actions secrets.
#
# The password is generated here and never printed. It is saved, with the key, in a private
# folder on this computer so you can back it up. Nothing is sent anywhere except the four
# encrypted GitHub secrets on your own repository.
#
# Usage:  bash scripts/create-upload-key.sh [output-folder]
set -euo pipefail

REPO="${EBBLY_REPO:-adarsh1pandey/ebbly}"
ALIAS="ebbly-upload"
OUT="${1:-$HOME/ebbly-upload-key}"
KEYSTORE="$OUT/ebbly-upload.keystore"
INFO="$OUT/ebbly-upload-key-info.txt"

fail() { printf '\n%s\n' "$1" >&2; exit 1; }

command -v keytool >/dev/null || fail "keytool was not found. It comes with Java. On a Mac: brew install --cask temurin   (then open a new terminal)"
command -v openssl >/dev/null || fail "openssl was not found."
command -v gh >/dev/null || fail "The GitHub CLI was not found. On a Mac: brew install gh   then: gh auth login"
gh auth status >/dev/null 2>&1 || fail "The GitHub CLI isn't signed in. Run: gh auth login"
gh repo view "$REPO" >/dev/null 2>&1 || fail "Can't reach $REPO with your GitHub login."

umask 077
if [ -e "$KEYSTORE" ]; then
  # Never make a second key: Play needs the same upload key for every update.
  # Re-adding the secrets from the saved key is safe, for example after a failed run.
  [ -r "$INFO" ] || fail "A key exists at $KEYSTORE but its note $INFO is missing. I won't overwrite the key."
  PASS="$(awk -F':[[:space:]]+' '/^Password:/{split($2,a," "); print a[1]; exit}' "$INFO")"
  [ -n "$PASS" ] || fail "Couldn't read the password from $INFO."
  echo "Using the key that already exists in $OUT."
else
  mkdir -p "$OUT"
  chmod 700 "$OUT"

  # 32 random letters and digits. PKCS12 keystores use one password for the store and the key.
  PASS="$(openssl rand -base64 48 | LC_ALL=C tr -dc 'A-Za-z0-9' | cut -c1-32)"
  [ "${#PASS}" -eq 32 ] || fail "Couldn't generate a password."

  keytool -genkeypair -noprompt \
    -storetype PKCS12 -keystore "$KEYSTORE" \
    -alias "$ALIAS" -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Ebbly Upload Key" \
    -storepass "$PASS" -keypass "$PASS" >/dev/null 2>&1 || fail "keytool couldn't create the key."

  SHA256_NEW="$(keytool -list -v -keystore "$KEYSTORE" -storepass "$PASS" -alias "$ALIAS" 2>/dev/null | awk -F': ' '/SHA256:/{print $2; exit}')"

  cat > "$INFO" <<INFOEOF
Ebbly Google Play upload key
Created: $(date -u '+%Y-%m-%d %H:%M UTC')

Keystore file: ebbly-upload.keystore (in this folder)
Key alias:     $ALIAS
Password:      $PASS   (same for the keystore and the key)
SHA-256:       $SHA256_NEW

Back up this folder somewhere safe and private (for example as a secure note
with the file attached in your password manager). Don't commit it to git.
INFOEOF
  chmod 600 "$INFO" "$KEYSTORE"
fi

keytool -list -keystore "$KEYSTORE" -storepass "$PASS" -alias "$ALIAS" >/dev/null 2>&1 || fail "The saved password doesn't open $KEYSTORE."
SHA256="$(keytool -list -v -keystore "$KEYSTORE" -storepass "$PASS" -alias "$ALIAS" 2>/dev/null | awk -F': ' '/SHA256:/{print $2; exit}')"

base64 < "$KEYSTORE" | tr -d '\n' | gh secret set ANDROID_KEYSTORE_BASE64 -R "$REPO" >/dev/null
printf '%s' "$PASS" | gh secret set ANDROID_KEYSTORE_PASSWORD -R "$REPO" >/dev/null
printf '%s' "$ALIAS" | gh secret set ANDROID_KEY_ALIAS -R "$REPO" >/dev/null
printf '%s' "$PASS" | gh secret set ANDROID_KEY_PASSWORD -R "$REPO" >/dev/null
unset PASS

cat <<DONE

Done. Your upload key is ready.

  Saved here:  $OUT
               (the key file and a note with its password)
  GitHub:      4 secrets added to $REPO
  SHA-256:     $SHA256

Next: back up that folder somewhere private, such as your password manager,
then let Claude know it's done so it can run a signed release build.
DONE
