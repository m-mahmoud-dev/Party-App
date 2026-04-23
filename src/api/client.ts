import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const normalizeApiUrl = (value: string) => value.trim().replace(/\/+$/, '');

const getDefaultApiUrl = () => {
  // @ts-ignore
  if (process.env.EXPO_PUBLIC_API_URL) {
    // @ts-ignore
    return normalizeApiUrl(process.env.EXPO_PUBLIC_API_URL);
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3000/api';
  }

  return 'http://127.0.0.1:3000/api';
};

function buildApiCandidates(primaryUrl: string): string[] {
  const candidates = new Set<string>();
  const normalizedPrimary = normalizeApiUrl(primaryUrl);
  candidates.add(normalizedPrimary);

  const ports = ['3000', '3001', '3002', '3003'];
  const defaults = Platform.OS === 'android'
    ? ports.map((port) => `http://10.0.2.2:${port}/api`)
    : [
        ...ports.map((port) => `http://127.0.0.1:${port}/api`),
        ...ports.map((port) => `http://localhost:${port}/api`),
      ];

  defaults.forEach((candidate) => candidates.add(candidate));

  for (const port of ports) {
    const portPattern = /:\d+\//;
    if (portPattern.test(normalizedPrimary)) {
      candidates.add(normalizedPrimary.replace(portPattern, `:${port}/`));
    }
  }

  return Array.from(candidates);
}

export const API_URL = getDefaultApiUrl();
export const API_BASE_URL = API_URL.replace(/\/api$/, '');
export const SUPPORT_PHONE = '+222 26 74 00 01';
export const SUPPORT_EMAIL = 'contact@central-headquarters.org';
const TOKEN_KEY = 'party_auth_token';

export async function getAuthToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(TOKEN_KEY);
  } catch (error) {
    console.error('Error getting auth token:', error);
    return null;
  }
}

export async function setAuthToken(token: string): Promise<void> {
  try {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  } catch (error) {
    console.error('Error setting auth token:', error);
  }
}

export async function removeAuthToken(): Promise<void> {
  try {
    await AsyncStorage.removeItem(TOKEN_KEY);
  } catch (error) {
    console.error('Error removing auth token:', error);
  }
}

interface RequestOptions extends RequestInit {
  data?: any;
  requireAuth?: boolean;
}

let lastSuccessfulApiUrl = API_URL;

export async function apiClient<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { data, requireAuth = true, ...customConfig } = options;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (customConfig.headers) {
    const extra = customConfig.headers as Record<string, string>;
    Object.assign(headers, extra);
  }

  if (requireAuth) {
    const token = await getAuthToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const config: RequestInit = {
    method: data ? 'POST' : 'GET',
    ...customConfig,
    headers,
  };

  if (data) {
    config.body = JSON.stringify(data);
  }

  const candidateUrls = [lastSuccessfulApiUrl, ...buildApiCandidates(API_URL)].filter(
    (value, index, array) => array.indexOf(value) === index,
  );

  let response: Response | null = null;
  let lastError: unknown;

  for (const candidate of candidateUrls) {
    try {
      response = await fetch(`${candidate}${endpoint}`, config);
      lastSuccessfulApiUrl = candidate;
      break;
    } catch (error) {
      lastError = error;
    }
  }

  if (!response) {
    throw lastError instanceof Error ? lastError : new Error('Unable to reach the backend API');
  }

  if (response.status === 401) {
    console.log('Unauthorized request. You might need to redirect to Login or refresh token.');
  }

  const resData = await response.json();
  if (response.ok) {
    return resData;
  }

  throw new Error(resData?.error || 'Something went wrong during the request');
}
