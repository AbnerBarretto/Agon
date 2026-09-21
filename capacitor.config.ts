import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.agon.workout',
  appName: 'Agon',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
