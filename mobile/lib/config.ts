import Constants from 'expo-constants';
import { localEndpoints } from './runtime';
export const { apiUrl: API_URL, authHost: AUTH_EMULATOR_HOST } = localEndpoints(
  Constants.expoConfig?.hostUri,
  process.env.EXPO_PUBLIC_API_URL,
  process.env.EXPO_PUBLIC_AUTH_EMULATOR_HOST,
);
