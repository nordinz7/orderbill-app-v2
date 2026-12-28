/** @type {import('expo/fingerprint').Config} */
module.exports = {
  sourceSkips: [
    // The commit hash is in `extra`, and would make every commit look like a native change.
    'ExpoConfigExtraSection',
    // Expo's defaults, which this list replaces.
    'PackageJsonAndroidAndIosScriptsIfNotContainRun',
    'ExpoConfigVersions',
    'ExpoConfigRuntimeVersionIfString',
    'EasJson',
    'Easignore',
    'AutolinkingConfigPaths',
  ],
};
