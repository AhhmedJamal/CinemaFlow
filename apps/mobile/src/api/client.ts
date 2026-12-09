import axios, { InternalAxiosRequestConfig } from 'axios';
import { clearAuthToken, getAuthToken } from '../storage/tokenStorage';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://127.0.0.1:8000/api/v1';

function generateIdempotencyKey(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function shouldAttachIdempotencyKey(method?: string): boolean {
  const normalized = (method ?? 'get').toLowerCase();
  return normalized === 'post' || normalized === 'patch' || normalized === 'put';
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const token = await getAuthToken();

  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }

  if (shouldAttachIdempotencyKey(config.method) && !config.headers.has('Idempotency-Key')) {
    config.headers.set('Idempotency-Key', generateIdempotencyKey());
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error?.response?.status === 401) {
      await clearAuthToken();
    }

    return Promise.reject(error);
  },
);