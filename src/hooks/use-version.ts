import Constants from 'expo-constants';
import { useEffect, useState } from 'react';

/** The version and git commit, such as "1.0.0 (c783b1a)". app.config.js adds the commit. */
export function useVersion(): string {
  const config = Constants.expoConfig;
  const [commit, setCommit] = useState<string | undefined>(config?.extra?.commit);

  // Reloading in development gets new code but keeps the config from when the project was opened,
  // so ask the dev server for the current commit.
  useEffect(() => {
    const bundleUrl = Constants.manifest2?.launchAsset?.url;
    if (!__DEV__ || !bundleUrl) return;
    let active = true;
    fetch(`${new URL(bundleUrl).origin}/`, {
      headers: { accept: 'application/json', 'expo-platform': process.env.EXPO_OS ?? '' },
    })
      .then((response) => response.json())
      .then((manifest) => active && setCommit(manifest.extra?.expoClient?.extra?.commit))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const version = config?.version ?? '–';
  return commit ? `${version} (${commit})` : version;
}
