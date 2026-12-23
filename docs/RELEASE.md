# Releasing Ebbly on Google Play

App id: `com.adarshpandey.ebbly` (set in `app.json`). Change it before the first upload if you want a different one. It can never change after the first upload.

## 1. Create your upload key (once, on your own computer)

```bash
keytool -genkeypair -v -storetype PKCS12 -keystore ebbly-upload.keystore \
  -alias ebbly-upload -keyalg RSA -keysize 2048 -validity 10000
```

Keep the file and both passwords somewhere safe, such as a password manager. Never commit it. With Play App Signing (the default), Google holds the real app signing key, and this upload key can be reset through Play support if it is lost.

## 2. Add GitHub secrets (repo > Settings > Secrets and variables > Actions)

| Secret                      | Value                                               |
| --------------------------- | --------------------------------------------------- |
| `ANDROID_KEYSTORE_BASE64`   | output of `base64 -i ebbly-upload.keystore` (macOS) |
| `ANDROID_KEYSTORE_PASSWORD` | keystore password                                   |
| `ANDROID_KEY_ALIAS`         | `ebbly-upload`                                      |
| `ANDROID_KEY_PASSWORD`      | key password                                        |
| `PLAY_SERVICE_ACCOUNT_JSON` | optional, only for automatic uploads (step 6)       |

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
