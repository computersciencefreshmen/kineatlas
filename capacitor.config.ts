import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.anatoflow.app',
  appName: 'AnatoFlow',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    allowNavigation: ['anatoflow.com', '*.anatoflow.com'],
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 900,
      launchAutoHide: false,
      backgroundColor: '#FAF8F5',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
    },
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#F8F7F6',
    },
  },
};

export default config;
