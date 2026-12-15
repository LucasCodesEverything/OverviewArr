// CI overrides for release builds. Everything else lives in app.json.
//   BUNDLE_ID       -> ios.bundleIdentifier (repo variable BUNDLE_ID_BASE)
//   APP_VERSION     -> version / CFBundleShortVersionString (from the v1.2.3 tag)
//   BUILD_NUMBER    -> ios.buildNumber / CFBundleVersion (always increasing)
module.exports = ({ config }) => {
  const { BUNDLE_ID, APP_VERSION, BUILD_NUMBER } = process.env;
  return {
    ...config,
    version: APP_VERSION || config.version,
    ios: {
      ...config.ios,
      bundleIdentifier: BUNDLE_ID || config.ios.bundleIdentifier,
      buildNumber: BUILD_NUMBER || config.ios.buildNumber || '1',
    },
  };
};
