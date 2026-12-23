// Lets CI set a unique Android versionCode for each release without editing app.json.
module.exports = ({ config }) => {
  const code = Number(process.env.ANDROID_VERSION_CODE);
  return {
    ...config,
    android: {
      ...config.android,
      versionCode: Number.isInteger(code) && code > 0 ? code : config.android.versionCode,
    },
  };
};
