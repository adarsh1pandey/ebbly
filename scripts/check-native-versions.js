#!/usr/bin/env node
/**
 * Fails when an installed native module doesn't match the version this Expo SDK was built with.
 * npm can pull in newer peer dependencies on its own, which breaks the Android build
 * long after JavaScript tests pass. This catches it in seconds.
 */
const semver = require('semver');
const bundled = require('expo/bundledNativeModules.json');

const problems = [];
for (const [name, range] of Object.entries(bundled)) {
  let version;
  try {
    version = require(`${name}/package.json`).version;
  } catch {
    continue;
  }
  if (!semver.satisfies(version, range)) problems.push(`${name} is ${version}, this Expo SDK needs ${range}`);
}

if (problems.length) {
  console.error('Native module versions out of line with the Expo SDK:\n- ' + problems.join('\n- '));
  console.error('Fix with: npx expo install --fix');
  process.exit(1);
}
console.log('Native module versions match the Expo SDK.');
