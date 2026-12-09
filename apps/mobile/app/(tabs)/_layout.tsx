import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  getHasUnreadTicket,
  subscribeTicketBadge,
} from '../../src/storage/tokenStorage';

export default function TabsLayout() {
  const [hasUnreadTicket, setHasUnreadTicket] = useState(false);

  useEffect(() => {
    void getHasUnreadTicket().then(setHasUnreadTicket);
    return subscribeTicketBadge(setHasUnreadTicket);
  }, []);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#14141C',
          borderTopColor: '#232332',
          height: 70,
          paddingBottom: 10,
          paddingTop: 8,
        },
        tabBarActiveTintColor: '#FF1D45',
        tabBarInactiveTintColor: '#8E8EA0',
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Movies',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="film-outline"
              size={size}
              color={typeof color === 'string' ? color : undefined}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          title: 'Tickets',
          tabBarIcon: ({ color, size }) => (
            <View style={styles.iconWrapper}>
              <Ionicons
                name="ticket-outline"
                size={size}
                color={typeof color === 'string' ? color : undefined}
              />
              {hasUnreadTicket ? <View style={styles.unreadDot} /> : null}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="wallet"
        options={{
          title: 'Wallet',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="wallet-outline"
              size={size}
              color={typeof color === 'string' ? color : undefined}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="person-outline"
              size={size}
              color={typeof color === 'string' ? color : undefined}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrapper: {
    position: 'relative',
  },
  unreadDot: {
    position: 'absolute',
    top: -1,
    right: -3,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF1D45',
    borderWidth: 1.5,
    borderColor: '#14141C',
  },
});
