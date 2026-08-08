import { APP_CONFIG } from '@/lib/constants/app';

export const appConfig = {
  ...APP_CONFIG,
  environment: process.env.NODE_ENV || 'development',
  isDev: process.env.NODE_ENV === 'development',
  isProd: process.env.NODE_ENV === 'production',
};
