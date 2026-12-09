import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { apiClient } from '../../../src/api/client';
import { Booking } from '../../../src/types/cinema';

/** Deterministic 11x11 visual QR matrix generated from the checkin_code */
function buildQrGrid(seed: string): boolean[][] {
  const size = 11;
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array(size).fill(false),
  );

  // Finder squares in 3 corners
  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        grid[r0 + r][c0 + c] = r !== 1 || c !== 1 || true;
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 3);
  drawFinder(size - 3, 0);

  let hash = 7;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 997;
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inFinder =
        (r < 3 && c < 3) ||
        (r < 3 && c >= size - 3) ||
        (r >= size - 3 && c < 3);
      if (!inFinder) {
        hash = (hash * 37 + r * 13 + c * 7) % 1013;
        grid[r][c] = hash % 2 === 0;
      }
    }
  }

  return grid;
}

export default function DigitalTicketScreen() {
  const { uuid } = useLocalSearchParams<{ uuid: string }>();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadTicket = useCallback(async (): Promise<void> => {
    if (!uuid) {
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const response = await apiClient.get<{ data: Booking }>(
        `/bookings/${uuid}`,
      );
      setBooking(response.data.data);
    } catch (error: any) {
      setErrorMessage(
        error?.response?.data?.message ?? 'تعذر تحميل بيانات التذكرة.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [uuid]);

  useEffect(() => {
    void loadTicket();
  }, [loadTicket]);

  const qrGrid = useMemo(
    () => buildQrGrid(booking?.checkin_code ?? uuid ?? 'CINEMAFLOW'),
    [booking?.checkin_code, uuid],
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color="#FF1D45" />
      </SafeAreaView>
    );
  }

  if (errorMessage || !booking) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.errorText}>
          {errorMessage ?? 'لم يتم العثور على التذكرة.'}
        </Text>
        <Pressable
          style={styles.backButtonWide}
          onPress={() => router.replace('/(tabs)/bookings')}
        >
          <Text style={styles.backButtonWideText}>العودة للتذاكر</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const seatsLabel =
    booking.seats?.map((s) => `${s.row_label}${s.seat_number}`).join(', ') ||
    '—';
  const showtimeLabel = booking.showtime?.starts_at
    ? new Date(booking.showtime.starts_at).toLocaleString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })
    : 'Scheduled';

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Pressable
          style={styles.iconButton}
          onPress={() => router.replace('/(tabs)/bookings')}
        >
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </Pressable>
        <Text style={styles.headerTitle}>Digital Ticket</Text>
        <View style={styles.iconSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.ticketCard}>
          <View style={styles.ticketTop}>
            <Text style={styles.ticketMovie}>
              {booking.showtime?.movie_title ?? 'CinemaFlow Screening'}
            </Text>
            <Text style={styles.ticketVenue}>
              {booking.showtime?.cinema_name ?? 'CinemaFlow'} •{' '}
              {booking.showtime?.hall_name ?? 'Main Hall'}
            </Text>

            <View style={styles.metaGrid}>
              <View style={styles.metaBlock}>
                <Text style={styles.metaLabel}>SHOWTIME</Text>
                <Text style={styles.metaValue}>{showtimeLabel}</Text>
              </View>
              <View style={styles.metaBlock}>
                <Text style={styles.metaLabel}>SEATS</Text>
                <Text style={styles.metaValue}>{seatsLabel}</Text>
              </View>
              <View style={styles.metaBlock}>
                <Text style={styles.metaLabel}>TOTAL</Text>
                <Text style={styles.metaValue}>{booking.total_amount} Cr</Text>
              </View>
              <View style={styles.metaBlock}>
                <Text style={styles.metaLabel}>STATUS</Text>
                <Text style={[styles.metaValue, styles.statusHighlight]}>
                  {booking.status.toUpperCase()}
                </Text>
              </View>
            </View>
          </View>

          {/* Perforated tear divider */}
          <View style={styles.perforationRow}>
            <View style={styles.notchLeft} />
            <View style={styles.dashedLine} />
            <View style={styles.notchRight} />
          </View>

          {/* QR Code Pass */}
          <View style={styles.ticketBottom}>
            <View style={styles.qrFrame}>
              {qrGrid.map((row, rIdx) => (
                <View key={rIdx} style={styles.qrRow}>
                  {row.map((filled, cIdx) => (
                    <View
                      key={cIdx}
                      style={[
                        styles.qrCell,
                        { backgroundColor: filled ? '#111118' : '#FFFFFF' },
                      ]}
                    />
                  ))}
                </View>
              ))}
            </View>

            <Text style={styles.checkinLabel}>CHECK-IN CODE</Text>
            <Text style={styles.checkinCode}>{booking.checkin_code}</Text>
            <Text style={styles.scanHint}>
              اعرض هذا الرمز لموظف البوابة عند دخول القاعة
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0D0D12',
  },
  center: {
    flex: 1,
    backgroundColor: '#0D0D12',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 10,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#14141C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconSpacer: {
    width: 40,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  ticketCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    overflow: 'hidden',
  },
  ticketTop: {
    padding: 24,
    gap: 8,
  },
  ticketMovie: {
    color: '#111118',
    fontSize: 22,
    fontWeight: '800',
  },
  ticketVenue: {
    color: '#6E6E80',
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 8,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginTop: 6,
  },
  metaBlock: {
    width: '45%',
    gap: 3,
  },
  metaLabel: {
    color: '#8E8EA0',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  metaValue: {
    color: '#111118',
    fontSize: 14,
    fontWeight: '700',
  },
  statusHighlight: {
    color: '#FF1D45',
  },
  perforationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 28,
    position: 'relative',
  },
  notchLeft: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#0D0D12',
    marginLeft: -12,
  },
  dashedLine: {
    flex: 1,
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: '#D4D4E0',
    marginHorizontal: 8,
  },
  notchRight: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#0D0D12',
    marginRight: -12,
  },
  ticketBottom: {
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  qrFrame: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E2EC',
    backgroundColor: '#FFFFFF',
    gap: 2,
    marginBottom: 4,
  },
  qrRow: {
    flexDirection: 'row',
    gap: 2,
  },
  qrCell: {
    width: 14,
    height: 14,
    borderRadius: 2,
  },
  checkinLabel: {
    color: '#8E8EA0',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  checkinCode: {
    color: '#111118',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 3,
  },
  scanHint: {
    color: '#6E6E80',
    fontSize: 12,
    textAlign: 'center',
  },
  errorText: {
    color: '#FF6B85',
    fontSize: 14,
    textAlign: 'center',
  },
  backButtonWide: {
    backgroundColor: '#FF1D45',
    borderRadius: 999,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  backButtonWideText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
