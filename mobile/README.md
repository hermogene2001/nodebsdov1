# BSDO Sale — Android & iOS apps

Both apps are native Capacitor WebView wrappers that load **only** `https://www.bsdosale.store`.
No storefront code is bundled in the apps: every page, product, image, API call, and Socket.IO
connection comes live from the website domain.

- **App name:** BSDO Sale
- **Android package / iOS bundle ID:** `store.bsdosale.app`
- **Remote URL:** `https://www.bsdosale.store`
- **Domain gating:** navigation is restricted to `bsdosale.store` and `*.bsdosale.store`.
  Off-domain links (Facebook, Instagram, WhatsApp, etc.) open in the device's browser;
  cleartext HTTP is disabled and the WebView uses an `https` scheme.

## Project layout

| Path | Purpose |
| --- | --- |
| `capacitor.config.ts` | App ID, remote URL, allowed navigation, HTTPS scheme |
| `android/app/src/main/res/values/colors.xml`, `ios/App/App/Info.plist` | Brand-colored status bar and native splash |
| `assets/icon.png`, `assets/splash.png` | Source artwork generated from `../logo.jpg` |
| `www/index.html` | Required Capacitor placeholder (never shown; remote URL loads immediately) |
| `android/` | Android Studio / Gradle project |
| `ios/App/App.xcodeproj` | Xcode project (Swift Package Manager via `ios/App/CapApp-SPM`) |
| `../.github/workflows/mobile-android.yml` | GitHub Actions: builds installable APK |
| `../.github/workflows/mobile-ios.yml` | GitHub Actions (macOS runner): builds signed iOS IPA / TestFlight |
| `../codemagic.yaml` | Codemagic alternative: builds signed iOS IPA (App Store & Ad-hoc) |

## Local development

```bash
cd mobile
npm ci
npx cap sync android      # or: npx cap sync ios
npx cap open android      # Android Studio
# On macOS only:
npx cap open ios          # Xcode
```

> **Windows note:** Apple requires macOS + Xcode to compile and sign an `.ipa`, so iOS builds
> cannot run on Windows. Use the GitHub Actions macOS workflow below (or Codemagic), or build on
> a Mac. `npx cap sync ios` also needs symlink privileges on Windows; the generated Xcode project
> is already committed, so macOS CI simply runs `npx cap sync ios`.

## Downloads

The footer on `https://www.bsdosale.store` links to the Android APK hosted on a public
[GitHub Release](https://github.com/hermogene2001/nodebsdov1/releases/tag/v1.0.0):
`https://github.com/hermogene2001/nodebsdov1/releases/download/v1.0.0/bsdosale-v1.0.0.apk`.
The iOS button is shown as "Coming soon" until a signed IPA / TestFlight build is published.

## Install on iPhone today (no Apple Developer account needed)

The website is also an installable PWA: open `https://www.bsdosale.store` in Safari on iPhone/iPad,
tap **Share → Add to Home Screen**, and BSDO Sale launches full-screen with its own icon from
`frontend/public/manifest.webmanifest` and `frontend/public/apple-touch-icon.png`.
The service worker (`frontend/public/sw.js`) is intentionally minimal — it never caches or
intercepts requests, so all content stays live from the website. This works immediately, while
App Store/TestFlight enrollment is in progress.

## CI builds

### Android APK (GitHub Actions)
Push a change under `mobile/` or run **Actions → Build BSDO Sale Android APK → Run workflow**.
An installable debug APK is uploaded as the `bsdosale-android-apks` artifact.

For a **signed release APK**, add repository secrets:
- `ANDROID_KEYSTORE_BASE64` (base64 of your `.keystore`/`.jks`)
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

Generate a keystore locally with:
```bash
keytool -genkey -v -keystore release.keystore -alias bsdosale -keyalg RSA -keysize 2048 -validity 10000
```

### iOS IPA (GitHub Actions on macOS — no Mac required)
The `.github/workflows/mobile-ios.yml` workflow runs on GitHub's `macos-latest` runner, syncs
Capacitor, and uses Xcode automatic signing with an App Store Connect API key to produce a signed
App Store `.ipa`. It runs manually via **Actions → Build BSDO Sale iOS IPA → Run workflow**.

One-time setup (Apple Developer Program enrollment, $99/yr, is required):

1. Enroll at [developer.apple.com/programs](https://developer.apple.com/programs) and copy your
   **Team ID** from Account → Membership.
2. In [App Store Connect](https://appstoreconnect.apple.com) → **Users and Access → Integrations →
   App Store Connect API**, generate an API key with **App Manager** access. Download the `.p8`
   file and note the **Key ID** and **Issuer ID**.
3. Create an app record for bundle ID `store.bsdosale.app` (or let Xcode automatic signing create
   it on the first build).
4. Add these repository secrets under **Settings → Secrets and variables → Actions**:
   - `APPLE_TEAM_ID` — your 10-character Team ID
   - `APP_STORE_CONNECT_API_KEY_ID` — key ID from step 2
   - `APP_STORE_CONNECT_API_ISSUER_ID` — issuer ID from step 2
   - `APP_STORE_CONNECT_API_KEY` — base64 contents of the `.p8` file
     (Windows: `[Convert]::ToBase64String([IO.File]::ReadAllBytes('AuthKey_XXXX.p8'))`;
     macOS: `base64 -i AuthKey_XXXX.p8 | tr -d '\n'`)
5. Run the workflow. The signed `.ipa` is uploaded as the `bsdosale-ios-ipa` artifact. Tick
   **Upload the signed IPA to TestFlight** when running the workflow to submit it directly.

**Codemagic alternative:** connect the `appstore_connect` environment group in Codemagic and run
the **BSDO Sale iOS (App Store)** or **BSDO Sale iOS (Ad-hoc / TestFlight)** workflow in
`codemagic.yaml`.

To build locally on macOS instead:
```bash
cd mobile
npm ci && npx cap sync ios
open ios/App/App.xcodeproj
# Select your team in Signing & Capabilities, then Product → Archive → Distribute App
```

## Updating icons / splash

Replace `assets/icon.png` (1024×1024) and `assets/splash.png` (2732×2732), then run:
```bash
npx capacitor-assets generate --iconBackgroundColor '#173a29' --splashBackgroundColor '#173a29'
npx cap sync
```

## Store submission checklist

1. Register `store.bsdosale.app` in Google Play Console and Apple Developer / App Store Connect.
2. Provide the app description, screenshots, and privacy policy URL
   (`https://www.bsdosale.store/legal/privacy`).
3. Note that the app displays the live BSDO Sale website; Apple guideline 4.2 (Minimum
   Functionality) can flag pure web wrappers, so be ready to explain the web-app architecture
   or add native capabilities (push notifications, deep links, biometrics) if requested.
