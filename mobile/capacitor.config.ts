import type { CapacitorConfig } from '@capacitor/cli';

const SITE_ORIGIN = 'https://www.bsdosale.store';

const config: CapacitorConfig = {
  appId: 'store.bsdosale.app',
  appName: 'BSDO Sale',
  webDir: 'www',

  // Load the live website only — no local web bundle is shipped in the app.
  server: {
    url: SITE_ORIGIN,
    cleartext: false,
    androidScheme: 'https',
    iosScheme: 'https',
    // Navigation is gated to BSDO Sale domains. Links to other hosts
    // (Facebook, Instagram, WhatsApp, etc.) open in the device browser.
    allowNavigation: [
      'bsdosale.store',
      '*.bsdosale.store',
    ],
  },

  plugins: {
    SplashScreen: {
      launchShowDuration: 800,
      backgroundColor: '#173a29',
      showSpinner: false,
      androidSplashResourceName: 'splash',
    },
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#173a29',
      overlaysWebView: false,
    },
  },
};

export default config;
