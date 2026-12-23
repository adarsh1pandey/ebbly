#!/usr/bin/env node
/* global __dirname */
/**
 * Adds a release signing config to the generated android/app/build.gradle.
 * The keystore and passwords come from environment variables set by CI secrets,
 * so no secret is ever written to the repository.
 *
 * Required env: ANDROID_KEYSTORE_PATH, ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD
 */
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'android', 'app', 'build.gradle');
const required = ['ANDROID_KEYSTORE_PATH', 'ANDROID_KEYSTORE_PASSWORD', 'ANDROID_KEY_ALIAS', 'ANDROID_KEY_PASSWORD'];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing ${missing.join(', ')}. Add the signing secrets in GitHub (see docs/RELEASE.md).`);
  process.exit(1);
}

let gradle = fs.readFileSync(file, 'utf8');
if (gradle.includes('signingConfigs.release')) {
  console.log('Release signing already configured.');
  process.exit(0);
}

const release = `
        release {
            storeFile file(System.getenv("ANDROID_KEYSTORE_PATH"))
            storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
            keyAlias System.getenv("ANDROID_KEY_ALIAS")
            keyPassword System.getenv("ANDROID_KEY_PASSWORD")
        }`;

const before = gradle;
gradle = gradle.replace(/signingConfigs \{\n/, (m) => m + release.slice(1) + '\n');
// Point only the release build type at the release config.
gradle = gradle.replace(
  /(release \{[^}]*?)signingConfig signingConfigs\.debug/,
  '$1signingConfig signingConfigs.release',
);
if (gradle === before || !gradle.includes('signingConfig signingConfigs.release')) {
  console.error('Could not find the signing blocks in build.gradle. The Expo template may have changed.');
  process.exit(1);
}
fs.writeFileSync(file, gradle);
console.log('Release signing configured from environment.');
