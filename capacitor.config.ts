import type { CapacitorConfig } from '@capacitor/cli';

const isLiveReload = process.env.CAP_LIVE === 'true' || !!process.env.CAP_SERVER_URL;
const liveServerUrl = process.env.CAP_SERVER_URL || 'http://192.168.8.234:4100';

const config: CapacitorConfig = {
  appId: 'com.healthforge.tracker',
  appName: 'HealthForge',
  webDir: 'dist',
  server: isLiveReload
    ? {
        url: liveServerUrl,
        cleartext: true,
        androidScheme: 'http',
      }
    : {
        androidScheme: 'https',
      },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#020617',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
    },
    StatusBar: {
      backgroundColor: '#020617',
    },
  },
};

export default config;
