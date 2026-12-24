# Releasing Ebbly on Google Play

App id: `com.adarshpandey.ebbly` (set in `app.json`). Change it before the first upload if you want a different one. It can never change after the first upload.

## 1 and 2. Create your upload key and add the GitHub secrets (one command, on your Mac)

You need Java (`brew install --cask temurin`) and the GitHub CLI signed in (`brew install gh`, then `gh auth login`). Then, from the repo folder:

```bash
bash scripts/create-upload-key.sh
```

It makes the key in `~/ebbly-upload-key/` with a random password that is never shown on screen, saves the password in a note next to the key, and adds the four secrets below to the repo. Running it again never makes a second key; it only re-adds the secrets from the saved one.

**Back up `~/ebbly-upload-key/` right away**, for example as a secure note with the key file attached in your password manager. Don't commit it. With Play App Signing (the default), Google holds the real app signing key, and a lost upload key can be reset through Play support, but that takes days.

| Secret                      | Value                                                        |
| --------------------------- | ------------------------------------------------------------ |
| `ANDROID_KEYSTORE_BASE64`   | the key file, base64 encoded                                 |
| `ANDROID_KEYSTORE_PASSWORD` | keystore password                                            |
| `ANDROID_KEY_ALIAS`         | `ebbly-upload`                                               |
| `ANDROID_KEY_PASSWORD`      | key password (same as the keystore password)                 |
| `PLAY_SERVICE_ACCOUNT_JSON` | optional, only for automatic uploads (step 6), added by hand |

## 3. Build the signed bundle

Actions tab > **Release Android** > Run workflow (leave "Upload" off), or push a tag:

```bash
git tag v1.0.0 && git push origin v1.0.0
```

Download `ebbly-release-aab-<n>` from the run. Each run uses its run number as the Android versionCode, so every build can be uploaded.

## 4. Play Console setup (your steps)

1. Create app: name **Ebbly**, default language English, App, Free.
2. Store listing: copy from `docs/STORE_LISTING.md`; upload `assets/store/play-icon-512.png`, a 1024×500 feature graphic and 4 to 8 phone screenshots.
3. Privacy policy URL: host `docs/PRIVACY.md` (GitHub Pages works) and paste the link.
4. App content:
   - Data safety: answers are in `docs/STORE_LISTING.md`.
   - Ads: No.
   - Content rating questionnaire: utility/productivity, no sensitive content.
   - Target audience: 18 and over is simplest (13+ also fine; avoid under-13, which adds Families rules).
   - Government app, financial features, health: No.
5. Testing > Closed testing: create a track, add at least 12 testers (an email list or a Google Group), upload the `.aab`, roll out.

New personal developer accounts must run a closed test with **at least 12 testers opted in for 14 days in a row** before production access ([Google's rule](https://support.google.com/googleplay/android-developer/answer/14151465)). Start this as early as possible. Testers who opt out early don't count. Ask testers to actually use the app a few times; Google asks about testing feedback when you apply for production.

6. Optional automatic uploads: Play Console > Setup > API access, create a service account with release permissions to this app, add its JSON key as `PLAY_SERVICE_ACCOUNT_JSON`, then run **Release Android** with "Upload" on. The first `.aab` must be uploaded by hand in the Console.

## 5. Before every release

- `npm run verify` is green, and CI is green on `main`.
- Bump `version` in `app.json` for user-visible releases (versionCode is automatic).
- Run the manual checklist in `docs/TEST_PLAN.md` on a real phone with the debug APK from CI.
