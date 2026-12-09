import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { apiClient } from '../../src/api/client';
import {
  clearAuthToken,
  getStoredUser,
  setStoredUser,
} from '../../src/storage/tokenStorage';
import { User } from '../../src/types/cinema';

export default function ProfileScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);

  const loadProfile = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    const cached = await getStoredUser();
    if (cached) {
      setUser(cached);
    }

    try {
      const response = await apiClient.get<{ user: User }>('/auth/me');
      if (response.data.user) {
        setUser(response.data.user);
        await setStoredUser(response.data.user);
      }
    } catch {
      // Keep cached user if offline
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadProfile();
    }, [loadProfile]),
  );

  async function handleLogout(): Promise<void> {
    setIsLoggingOut(true);
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Proceed with local token cleanup even if request fails
    } finally {
      await clearAuthToken();
      setIsLoggingOut(false);
      router.replace('/(auth)/login');
    }
  }

  const initials = (user?.name ?? 'CF').slice(0, 2).toUpperCase();
  const isStaff = user?.role === 'staff' || user?.role === 'admin';

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Profile</Text>

      <View style={styles.identityCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <View style={styles.identityInfo}>
          {isLoading && !user ? (
            <ActivityIndicator color="#FF1D45" />
          ) : (
            <>
              <Text style={styles.userName}>{user?.name ?? 'Guest User'}</Text>
              <Text style={styles.userEmail}>
                {user?.email ?? '—'}
              </Text>
              <View style={styles.roleBadge}>
                <Text style={styles.roleText}>
                  {(user?.role ?? 'customer').toUpperCase()}
                </Text>
              </View>
            </>
          )}
        </View>
      </View>

      <View style={styles.menuCard}>
        <Pressable
          style={styles.menuRow}
          onPress={() => router.push('/(tabs)/wallet')}
        >
          <View style={styles.menuLeft}>
            <Ionicons name="wallet-outline" size={20} color="#FF1D45" />
            <Text style={styles.menuLabel}>Wallet Balance</Text>
          </View>
          <Text style={styles.menuValue}>
            {user?.credit_balance ?? '0.00'} Cr
          </Text>
        </Pressable>

        <View style={styles.divider} />

        <Pressable
          style={styles.menuRow}
          onPress={() => router.push('/(tabs)/bookings')}
        >
          <View style={styles.menuLeft}>
            <Ionicons name="ticket-outline" size={20} color="#FFFFFF" />
            <Text style={styles.menuLabel}>My Tickets</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#6E6E80" />
        </Pressable>

        {isStaff ? (
          <>
            <View style={styles.divider} />
            <Pressable
              style={styles.menuRow}
              onPress={() => router.push('/staff/scanner')}
            >
              <View style={styles.menuLeft}>
                <Ionicons name="scan-outline" size={20} color="#38BDF8" />
                <Text style={styles.menuLabel}>Staff QR Check-In</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#6E6E80" />
            </Pressable>
          </>
        ) : null}
      </View>

      <Pressable
        style={styles.logoutButton}
        disabled={isLoggingOut}
        onPress={() => void handleLogout()}
      >
        {isLoggingOut ? (
          <ActivityIndicator color="#FF1D45" />
        ) : (
          <>
            <Ionicons name="log-out-outline" size={20} color="#FF1D45" />
            <Text style={styles.logoutText}>تسجيل الخروج</Text>
          </>
        )}
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D0D12',
    paddingTop: 14,
    paddingHorizontal: 20,
    gap: 18,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
  },
  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: '#14141C',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#232332',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FF1D45',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  identityInfo: {
    flex: 1,
    gap: 4,
  },
  userName: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  userEmail: {
    color: '#A5A5B5',
    fontSize: 13,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    marginTop: 4,
    backgroundColor: '#1E1E2A',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  roleText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  menuCard: {
    backgroundColor: '#14141C',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#232332',
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuLabel: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  menuValue: {
    color: '#FF1D45',
    fontSize: 14,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: '#232332',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 29, 69, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 29, 69, 0.35)',
    borderRadius: 16,
    paddingVertical: 15,
    marginTop: 6,
  },
  logoutText: {
    color: '#FF1D45',
    fontSize: 15,
    fontWeight: '700',
  },
});
