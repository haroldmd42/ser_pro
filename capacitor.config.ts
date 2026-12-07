import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.vertice.academico',
  appName: 'Vértice Académico',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SystemBars: {
      insetsHandling: 'disable',
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_notify',
      iconColor: '#FF6B4A',
    },
  },
};

export default config;
