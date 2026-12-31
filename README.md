<div align="center">

<img src="assets/images/icon.png" alt="Orderbill icon" width="110" />

# Orderbill

**Track orders, billing and payments for a small business. Works offline, and all data stays on your phone.**

[![Release](https://img.shields.io/github/v/release/nordinz7/orderbill-app-v2?include_prereleases&label=release&logo=github)](https://github.com/nordinz7/orderbill-app-v2/releases)
[![Last commit](https://img.shields.io/github/last-commit/nordinz7/orderbill-app-v2?logo=github)](https://github.com/nordinz7/orderbill-app-v2/commits/main)
[![License](https://img.shields.io/github/license/nordinz7/orderbill-app-v2)](LICENSE)

![Expo SDK 58](https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo&logoColor=white)
![React Native 0.88](https://img.shields.io/badge/React_Native-0.88-20232A?logo=react&logoColor=61DAFB)
![TypeScript 6.0](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)
![SQLite, offline](https://img.shields.io/badge/SQLite-offline-003B57?logo=sqlite&logoColor=white)
![Android APK](https://img.shields.io/badge/Android-APK-34A853?logo=android&logoColor=white)

</div>

## Features

- **Customers:** see what each one owes, search by name or phone, and import from contacts
- **Entries:** record orders and payments, with a running balance and a filter for orders not priced yet
- **Invoices:** share an invoice as an image for any date range
- **Reports:** see orders, payments and money owed, for all customers or one, and for any dates
- **Backup and restore:** export your data to a file and bring it back later
- **English and Tamil**, with dark mode

## Install on Android

1. Open [Releases](https://github.com/nordinz7/orderbill-app-v2/releases) and download the latest `.apk`.
2. Open the file on your phone, and allow installs from that source if Android asks.

To upgrade, install the new APK over the old one. **Don't uninstall first:** your records are stored only on the phone, so uninstalling deletes them. Make a backup in Settings before you upgrade.

Early test builds used the package name `com.nordinopenlabs.orderbillv2`, so newer builds install next to them as a separate app. Back up in the early build and restore in the new one before you uninstall it.

## Development

You need [Bun](https://bun.sh), the Node version in [.nvmrc](.nvmrc), and the Android SDK. The app doesn't run in Expo Go.

```bash
bun install
bunx expo run:android
```

| Command | What it does |
| --- | --- |
| `bun run check` | Typecheck, lint and tests |
| `bun run doctor` | Check the Expo setup for problems |
| `bun run build:android` | Build a test APK on EAS |
| `bun run build:list` | List recent builds |
| `bun run release:playstore` | Run the checks, build for Google Play and submit to internal testing |
| `bun run build:playstore` | Build for Google Play without submitting |
| `bun run submit:playstore` | Submit a finished build to internal testing |
| `bun run submit:list` | List recent Google Play submissions |
| `bun run version:playstore` | Show the latest Android version code |
| `bun run ota:preview` | Send an over-the-air (OTA) update to test builds |
| `bun run ota:production` | Send an OTA update to production builds |

Screens are in `src/app`, the database is in `src/db`, and the full spec is in [PLAN.md](PLAN.md).

## Releasing

GitHub holds the code, version tags and APK downloads. [Expo (EAS)](https://expo.dev) builds the app and delivers OTA updates.

### Which kind of release?

| What changed | What to do |
| --- | --- |
| Only JavaScript, styles or images | Send an OTA update |
| Native library, Expo SDK, permissions or app icon | Raise `version` in `app.json`, then make a new build and a GitHub release |

An update only reaches builds with the same channel and the same app version. Raising `version` for native changes keeps updates away from older builds that can't run them.

### Send an OTA update

Commit first, so the update can be traced to a commit.

```bash
bun run check
bun run ota:preview --message "Fix invoice total"
```

Close and reopen the app, up to twice, to see the change.

### Publish an APK on GitHub

1. Raise `version` in `app.json` if needed, then commit and push.
2. Run `bun run check`, then `bun run build:android`.
3. When the build finishes, download the APK from its page on expo.dev and rename it, for example to `orderbill-1.0.0.apk`.
4. Create the release on the commit that was built, which the build page also shows:

   ```bash
   gh release create v1.0.0 ./orderbill-1.0.0.apk \
     --target <full-commit-sha> \
     --title "Orderbill 1.0.0" \
     --generate-notes \
     --prerelease
   ```

These APKs use the `preview` channel, so they also receive test updates. That is why the release is marked as a pre-release.

### Publish on Google Play

One-time setup:

1. Use the existing app in [Play Console](https://play.google.com/console), `com.nordinopenlabs.orderbill`. This app replaces the older one there.
2. Run `bunx eas-cli credentials --platform android` and set the upload key to the one the older app used. Google Play rejects any other key.
3. Run `bunx eas-cli build:version:set --platform android --profile production` and enter `20`, the older app's last version code.
4. Create a Google service account key, and give the account permission to release the app in Play Console.
5. Run `bunx eas-cli credentials --platform android` again and upload the service account key to EAS. Never commit it.

For each release:

1. Raise `version` in `app.json` if that version already has a git tag, then commit and push. EAS raises the version code itself.
2. Run `bun run release:playstore`. It sends the build to the **internal testing** track.
3. Install the app from Google Play with a tester account and test it. Also test updating from the version that users have now, and check that their records are still there.
4. If you find a bug, fix it, commit and go back to step 2. Keep the same `version` unless native code changed.
5. In Play Console, promote the tested release to production. Don't make a new build, so that users get exactly what you tested. Start with about 20% of users.
6. Tag the commit that was built, which the build page on expo.dev shows. `main` may have moved on since then.

   ```bash
   git tag -a v1.1.0 <full-commit-sha> -m "Orderbill 1.1.0"
   git push origin v1.1.0
   ```

7. Watch for crashes in Play Console, then raise the rollout to 100%.

Each version has one tag. If you also publish an APK for it on GitHub, build the APK from the same commit.

If the build works but the submission fails, run `bun run submit:playstore` and pick the production build. Don't pick a `preview` build, which is an APK for testing.

These builds use the `production` channel, so they receive updates from `bun run ota:production`. An update reaches internal testers and production users on the same `version` at once, so test it with `bun run ota:preview` first.

Back up before you switch a phone between a GitHub APK and the Google Play app. If they are signed with different keys, Android makes you uninstall one first, which deletes its records.

## License

[MIT](LICENSE)
