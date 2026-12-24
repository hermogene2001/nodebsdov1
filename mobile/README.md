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
| `.github/workflows/mobile-android.yml` | GitHub Actions: builds installable APK |
| `../codemagic.yaml` | Codemagic: builds signed iOS IPA (App Store & Ad-hoc) |

## Local development

```bash
cd mobile
npm ci
npx cap sync android      # or: npx cap sync ios
npx cap open android      # Android Studio
# On macOS only:
npx cap open ios          # Xcode
```

> **Windows note:** `npx cap sync ios` needs symlink privileges (Developer Mode or an elevated
> shell) for Capacitor's SPM symlinks. Run iOS sync/build on macOS or in Codemagic CI. The
> generated Xcode project is already committed, so macOS CI simply runs `npx cap sync ios`.

## Downloads

The footer on `https://www.bsdosale.store` links to the Android APK hosted on a public
[GitHub Release](https://github.com/hermogene2001/nodebsdov1/releases/tag/v1.0.0):
`https://github.com/hermogene2001/nodebsdov1/releases/download/v1.0.0/bsdosale-v1.0.0.apk`.
The iOS button is shown as "Coming soon" until a signed IPA / TestFlight build is published.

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

### iOS IPA (Codemagic)
Connect the `appstore_connect` environment group (App Store Connect API key with App Manager
access) in Codemagic, then run the **BSDO Sale iOS (App Store)** or **BSDO Sale iOS (Ad-hoc /
TestFlight)** workflow. Codemagic fetches the signing certificate and provisioning profile for
`store.bsdosale.app`, runs `npx cap sync ios`, and produces a signed `.ipa`.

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
