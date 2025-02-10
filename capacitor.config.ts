import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.meditation.couples',
  appName: 'Dear Butterflies',
  webDir: 'dist/public',
  server: {
    androidScheme: 'https',
    iosScheme: 'https',
    hostname: 'app',
    cleartext: true
  },
  ios: {
    contentInset: 'automatic',
    backgroundColor: '#ffffff',
    preferredContentMode: 'mobile',
    scheme: 'app',
    limitsNavigationsToAppBoundDomains: true,
    handleApplicationNotifications: true,
    webContentsDebuggingEnabled: true,
    cordovaLinkerFlags: ['-ObjC'],
    minVersion: '14.0',
    build: {
      development: {
        developmentTeam: "YOUR_TEAM_ID", // This will be replaced with your actual team ID
        automaticProvisioning: true,
        buildFlag: [
          "-UseModernBuildSystem=0"
        ]
      }
    }
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: "#ffffff",
      showSpinner: false,
      androidScaleType: "CENTER_CROP",
      splashImmersive: false,
      layoutName: "launch_screen",
      useDialog: false,
    },
  }
};

export default config;