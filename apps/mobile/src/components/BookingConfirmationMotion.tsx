import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

export type BookingConfirmationState = 'loading' | 'confirmed' | 'error';

export interface BookingConfirmationMotionProps {
  /** Current state of the booking confirmation flow */
  status?: BookingConfirmationState;
  /** Optional error message shown when status === 'error' */
  errorMessage?: string | null;
  /** Called 500ms after the check animation finishes (matches Figma 6:18994 -> 6:22814) */
  onComplete?: () => void;
  /** Called when the user taps Retry on error */
  onRetry?: () => void;
}

const CAPSULE_TRACK_WIDTH = 52.5; // 60 * (1 - 2 * 0.0625) from node 1:4665
const CAPSULE_TRACK_HEIGHT = 15; // 60 * (1 - 2 * 0.375) from node 1:4665
const CAPSULE_PILL_WIDTH = 22.5; // ~42.85% of track width from node 1:4670
const CHECK_CIRCLE_SIZE = 158; // 390 * (1 - 0.2974 * 2) from node 1:11727

/**
 * Implements the Figma Cinema Booking Confirmation motion sequence:
 * - `.Animation` (node 1:4663): 3-step capsule sweep (150ms linear -> 150ms linear -> 500ms rest)
 * - `Confirmation - Animation` -> `Confirmation - Check` (nodes 6:18894 -> 6:18994):
 *   958ms bouncy spring expansion of the 50%-opacity stroke into a 158px ring + 128px checkmark
 * - Post-confirmation redirect trigger after 500ms (node 6:18994 -> 6:22814)
 */
export function BookingConfirmationMotion({
  status = 'loading',
  errorMessage = null,
  onComplete,
  onRetry,
}: BookingConfirmationMotionProps) {
  const [reduceMotion, setReduceMotion] = useState(false);

  // Background crimson radial reveal (node 1:11624 / 1:11724)
  const bgReveal = useRef(new Animated.Value(0)).current;

  // Phase 1: Capsule loader track values (node 1:4663)
  const pillTranslateX = useRef(new Animated.Value(-CAPSULE_PILL_WIDTH - 4)).current;
  const pillScaleY = useRef(new Animated.Value(1)).current;
  const loaderOpacity = useRef(new Animated.Value(1)).current;

  // Phase 2: Morph from capsule stroke (52.5x15) to check circle (158x158) + check icon (128x128)
  const ringWidth = useRef(new Animated.Value(CAPSULE_TRACK_WIDTH)).current;
  const ringHeight = useRef(new Animated.Value(CAPSULE_TRACK_HEIGHT)).current;
  const ringBorderWidth = useRef(new Animated.Value(3.75)).current;
  const checkScale = useRef(new Animated.Value(0.01)).current;
  const checkOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) {
        setReduceMotion(enabled);
      }
    });

    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled) => {
        setReduceMotion(enabled);
      },
    );

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  // Initial crimson background entrance
  useEffect(() => {
    if (reduceMotion) {
      bgReveal.setValue(1);
      return;
    }

    Animated.timing(bgReveal, {
      toValue: 1,
      duration: 300,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [bgReveal, reduceMotion]);

  // Phase 1 loop: `.Animation` (1:4664 -> 1:4668 -> 1:4672 -> loop)
  useEffect(() => {
    if (status !== 'loading') {
      return;
    }

    // Reset morph targets when returning to loading (e.g. retry)
    loaderOpacity.setValue(1);
    ringWidth.setValue(CAPSULE_TRACK_WIDTH);
    ringHeight.setValue(CAPSULE_TRACK_HEIGHT);
    ringBorderWidth.setValue(3.75);
    checkScale.setValue(0.01);
    checkOpacity.setValue(0);

    if (reduceMotion) {
      pillTranslateX.setValue((CAPSULE_TRACK_WIDTH - CAPSULE_PILL_WIDTH) / 2);
      pillScaleY.setValue(0.5);
      return;
    }

    let cancelled = false;
    let activeAnim: Animated.CompositeAnimation | null = null;

    const runStepLoop = () => {
      if (cancelled) {
        return;
      }

      pillTranslateX.setValue(-CAPSULE_PILL_WIDTH - 4);
      pillScaleY.setValue(1);

      const stepSequence = Animated.sequence([
        // Step 1 -> Step 2: 150ms linear into center
        Animated.parallel([
          Animated.timing(pillTranslateX, {
            toValue: (CAPSULE_TRACK_WIDTH - CAPSULE_PILL_WIDTH) / 2,
            duration: 150,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
          Animated.timing(pillScaleY, {
            toValue: 0.5,
            duration: 150,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
        ]),
        // Step 2 -> Step 3: 150ms linear out to right edge
        Animated.parallel([
          Animated.timing(pillTranslateX, {
            toValue: CAPSULE_TRACK_WIDTH + 4,
            duration: 150,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
          Animated.timing(pillScaleY, {
            toValue: 1,
            duration: 150,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
        ]),
        // Step 3 -> Step 1: 500ms rest before restarting
        Animated.delay(500),
      ]);

      activeAnim = stepSequence;
      stepSequence.start(({ finished }) => {
        if (finished && !cancelled) {
          runStepLoop();
        }
      });
    };

    runStepLoop();

    return () => {
      cancelled = true;
      activeAnim?.stop();
    };
  }, [
    checkOpacity,
    checkScale,
    loaderOpacity,
    pillScaleY,
    pillTranslateX,
    reduceMotion,
    ringBorderWidth,
    ringHeight,
    ringWidth,
    status,
  ]);

  // Phase 2 & 3: Morph into `Confirmation - Check` (6:18994), then notify after 500ms
  useEffect(() => {
    if (status !== 'confirmed') {
      return;
    }

    let completeTimer: ReturnType<typeof setTimeout> | null = null;

    if (reduceMotion) {
      loaderOpacity.setValue(0);
      ringWidth.setValue(CHECK_CIRCLE_SIZE);
      ringHeight.setValue(CHECK_CIRCLE_SIZE);
      ringBorderWidth.setValue(6);
      checkScale.setValue(1);
      checkOpacity.setValue(1);

      completeTimer = setTimeout(() => {
        onComplete?.();
      }, 500);

      return () => {
        if (completeTimer) {
          clearTimeout(completeTimer);
        }
      };
    }

    // Figma SMART_ANIMATE BOUNCY (~958ms) from capsule stroke to 158px ring + 128px check
    const morphAnimation = Animated.parallel([
      Animated.timing(loaderOpacity, {
        toValue: 0,
        duration: 150,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.spring(ringWidth, {
        toValue: CHECK_CIRCLE_SIZE,
        stiffness: 140,
        damping: 11,
        mass: 1,
        useNativeDriver: false,
      }),
      Animated.spring(ringHeight, {
        toValue: CHECK_CIRCLE_SIZE,
        stiffness: 140,
        damping: 11,
        mass: 1,
        useNativeDriver: false,
      }),
      Animated.timing(ringBorderWidth, {
        toValue: 6,
        duration: 300,
        easing: Easing.out(Easing.ease),
        useNativeDriver: false,
      }),
      Animated.timing(checkOpacity, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.spring(checkScale, {
        toValue: 1,
        stiffness: 155,
        damping: 10,
        mass: 0.9,
        useNativeDriver: true,
      }),
    ]);

    morphAnimation.start(({ finished }) => {
      if (finished && onComplete) {
        completeTimer = setTimeout(() => {
          onComplete();
        }, 500);
      }
    });

    return () => {
      morphAnimation.stop();
      if (completeTimer) {
        clearTimeout(completeTimer);
      }
    };
  }, [
    checkOpacity,
    checkScale,
    loaderOpacity,
    onComplete,
    reduceMotion,
    ringBorderWidth,
    ringHeight,
    ringWidth,
    status,
  ]);

  return (
    <View style={styles.root} accessibilityLiveRegion="polite">
      {/* Crimson fill expansion matching Ellipse 8 (#FF1D45) */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.crimsonBackdrop,
          {
            opacity: bgReveal,
            transform: [
              {
                scale: bgReveal.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.88, 1],
                }),
              },
            ],
          },
        ]}
      />

      {status === 'error' ? (
        <View style={styles.errorCard}>
          <Text style={styles.errorTitle}>Booking Failed</Text>
          <Text style={styles.errorBody}>
            {errorMessage || 'Could not confirm your seats. Please try again.'}
          </Text>
          {onRetry ? (
            <Pressable style={styles.retryButton} onPress={onRetry}>
              <Text style={styles.retryButtonText}>Try Again</Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <View style={styles.centerStage}>
          {/* Animated outer stroke shared between `.Animation` and `Confirmation - Check` */}
          <Animated.View
            style={[
              styles.sharedStrokeRing,
              {
                width: ringWidth,
                height: ringHeight,
                borderWidth: ringBorderWidth,
              },
            ]}
          />

          {/* Phase 1 moving pill inside clipped capsule bounds */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.capsuleClip,
              {
                opacity: loaderOpacity,
              },
            ]}
          >
            <Animated.View
              style={[
                styles.capsuleFill,
                {
                  transform: [
                    { translateX: pillTranslateX },
                    { scaleY: pillScaleY },
                  ],
                },
              ]}
            />
          </Animated.View>

          {/* Phase 2 checkmark matching 128x128 Figma vector (`1:11728`) */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.checkContainer,
              {
                opacity: checkOpacity,
                transform: [{ scale: checkScale }],
              },
            ]}
          >
            <View style={styles.checkMarkCanvas}>
              <View style={styles.checkShortArm} />
              <View style={styles.checkLongArm} />
            </View>
          </Animated.View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  crimsonBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#FF1D45',
  },
  centerStage: {
    width: CHECK_CIRCLE_SIZE,
    height: CHECK_CIRCLE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sharedStrokeRing: {
    position: 'absolute',
    borderRadius: 9999,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  capsuleClip: {
    position: 'absolute',
    width: CAPSULE_TRACK_WIDTH,
    height: CAPSULE_TRACK_HEIGHT,
    borderRadius: 9999,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  capsuleFill: {
    position: 'absolute',
    left: 0,
    width: CAPSULE_PILL_WIDTH,
    height: CAPSULE_TRACK_HEIGHT,
    borderRadius: 9999,
    backgroundColor: '#FFFFFF',
  },
  checkContainer: {
    width: 128,
    height: 128,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMarkCanvas: {
    width: 64,
    height: 48,
    position: 'relative',
  },
  checkShortArm: {
    position: 'absolute',
    left: 6,
    top: 23,
    width: 24,
    height: 10.5,
    borderRadius: 5.25,
    backgroundColor: '#FFFFFF',
    transform: [{ rotate: '45deg' }],
  },
  checkLongArm: {
    position: 'absolute',
    left: 16,
    top: 17,
    width: 48,
    height: 10.5,
    borderRadius: 5.25,
    backgroundColor: '#FFFFFF',
    transform: [{ rotate: '-45deg' }],
  },
  errorCard: {
    backgroundColor: '#14141C',
    borderRadius: 24,
    padding: 24,
    marginHorizontal: 24,
    alignItems: 'center',
    gap: 12,
  },
  errorTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
  },
  errorBody: {
    color: '#A5A5B5',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  retryButton: {
    marginTop: 8,
    backgroundColor: '#FF1D45',
    borderRadius: 9999,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
