import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { User } from '../types/cinema';

const ACCESS_TOKEN_KEY = 'cinemaflow_access_token';
const USER_PROFILE_KEY = 'cinemaflow_user_profile';
const UNREAD_TICKET_KEY = 'cinemaflow_unread_ticket';

let memoryToken: string | null = null;
let memoryUserJson: string | null = null;
let memoryUnreadTicket = false;
const badgeListeners = new Set<(hasUnread: boolean) => void>();

async function readItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      return typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
    } catch {
      return null;
    }
  }

  return SecureStore.getItemAsync(key);
}

async function writeItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, value);
      }
    } catch {
      // Ignore storage quota errors
    }
    return;
  }

  await SecureStore.setItemAsync(key, value);
}

async function removeItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(key);
      }
    } catch {
      // Ignore
    }
    return;
  }

  await SecureStore.deleteItemAsync(key);
}

export async function getAuthToken(): Promise<string | null> {
  const value = await readItem(ACCESS_TOKEN_KEY);
  return value ?? memoryToken;
}

export async function setAuthToken(token: string): Promise<void> {
  memoryToken = token;
  await writeItem(ACCESS_TOKEN_KEY, token);
}

export async function clearAuthToken(): Promise<void> {
  memoryToken = null;
  memoryUserJson = null;
  await removeItem(ACCESS_TOKEN_KEY);
  await removeItem(USER_PROFILE_KEY);
}

export async function getStoredUser(): Promise<User | null> {
  const raw = (await readItem(USER_PROFILE_KEY)) ?? memoryUserJson;
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export async function setStoredUser(user: User): Promise<void> {
  const serialized = JSON.stringify(user);
  memoryUserJson = serialized;
  await writeItem(USER_PROFILE_KEY, serialized);
}

export async function getHasUnreadTicket(): Promise<boolean> {
  const raw = await readItem(UNREAD_TICKET_KEY);
  if (raw === null) {
    return memoryUnreadTicket;
  }
  return raw === '1';
}

export async function setHasUnreadTicket(hasUnread: boolean): Promise<void> {
  memoryUnreadTicket = hasUnread;
  await writeItem(UNREAD_TICKET_KEY, hasUnread ? '1' : '0');
  badgeListeners.forEach((listener) => listener(hasUnread));
}

export function subscribeTicketBadge(listener: (hasUnread: boolean) => void): () => void {
  badgeListeners.add(listener);
  return () => {
    badgeListeners.delete(listener);
  };
}

export const tokenStorage = {
  getToken: getAuthToken,
  setToken: setAuthToken,
  clearToken: clearAuthToken,
};
