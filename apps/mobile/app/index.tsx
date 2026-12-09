import React, { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { getAuthToken } from '../src/storage/tokenStorage';

export default function SplashGateScreen() {
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.88)).current;
  const pillTranslateX = useRef(new Animated.Value(-26)).current;

  useEffect(() => {
    let active = true;
    let loopAnim: Animated.CompositeAnimation | null = null;

    const bootstrap = async () => {
      const reduceMotion = await AccessibilityInfo.isReduceMotionEnabled();

      if (reduceMotion) {
        logoOpacity.setValue(1);
        logoScale.setValue(1);
        pillTranslateX.setValue(15);
      } else {
        Animated.parallel([
          Animated.timing(logoOpacity, {
            toValue: 1,
            duration: 380,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.spring(logoScale, {
            toValue: 1,
            stiffness: 150,
            damping: 13,
            mass: 0.9,
            useNativeDriver: true,
          }),
        ]).start();

        loopAnim = Animated.loop(
          Animated.sequence([
            Animated.timing(pillTranslateX, {
              toValue: 56,
              duration: 520,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(pillTranslateX, {
              toValue: -26,
              duration: 0,
              useNativeDriver: true,
            }),
          ]),
        );
        loopAnim.start();
      }

      const [token] = await Promise.all([
        getAuthToken(),
        new Promise((resolve) => setTimeout(resolve, reduceMotion ? 120 : 650)),
      ]);

      if (!active) {
        return;
      }

      if (token) {
        router.replace('/(tabs)/home');
      } else {
        router.replace('/(auth)/login');
      }
    };

    void bootstrap();

    return () => {
      active = false;
      loopAnim?.stop();
    };
  }, [logoOpacity, logoScale, pillTranslateX]);

  return (
    <View style={styles.root}>
      {/* Subtle crimson cinema spotlight */}
      <View pointerEvents="none" style={styles.topGlow} />

      <Animated.View
        style={[
          styles.brandContainer,
          {
            opacity: logoOpacity,
            transform: [{ scale: logoScale }],
          },
        ]}
      >
        <View style={styles.logoCircle}>
          <Ionicons name="film" size={38} color="#FFFFFF" />
        </View>
        <Text style={styles.brandTitle}>CinemaFlow</Text>
        <Text style={styles.brandTagline}>SEAT • BOOK • EXPERIENCE</Text>
      </Animated.View>

      {/* Figma-styled capsule sweep indicator */}
      <View style={styles.loaderTrack}>
        <Animated.View
          style={[
            styles.loaderPill,
            { transform: [{ translateX: pillTranslateX }] },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0D0D12',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  topGlow: {
    position: 'absolute',
    top: -140,
    width: 360,
    height: 360,
    borderRadius: 180,
    backgroundColor: '#FF1D45',
    opacity: 0.16,
  },
  brandContainer: {
    alignItems: 'center',
    gap: 12,
  },
  logoCircle: {
    width: 84,
    height: 84,
    borderRadius: 28,
    backgroundColor: '#FF1D45',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF1D45',
    shadowOpacity: 0.55,
    shadowRadius: 22,
    elevation: 12,
    marginBottom: 4,
  },
  brandTitle: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  brandTagline: {
    color: '#8E8EA0',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2.8,
  },
  loaderTrack: {
    position: 'absolute',
    bottom: 72,
    width: 56,
    height: 14,
    borderRadius: 999,
    borderWidth: 2.5,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  loaderPill: {
    width: 24,
    height: 10,
    borderRadius: 999,
    backgroundColor: '#FF1D45',
  },
});
