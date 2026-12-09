import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import { setHasUnreadTicket } from '../../../src/storage/tokenStorage';
import { Booking, ShowtimeSeat } from '../../../src/types/cinema';

const PROJECTION_FORMATS = ['IMAX', 'Standard 2D', 'VIP Lounge', '4DX 3D'];

function SeatIcon({
  seat,
  isSelected,
  onPress,
}: {
  seat: ShowtimeSeat;
  isSelected: boolean;
  onPress: () => void;
}) {
  const isTaken = seat.status === 'booked';
  const isHeld = seat.status === 'held';
  const isCouple = seat.seat_type === 'couple';
  const isVip = seat.seat_type === 'vip';

  const disabled = isTaken || isHeld;
  const fillColor = isSelected
    ? '#FF1D45'
    : isHeld
      ? '#F97316'
      : isVip
        ? '#FACC15'
        : '#FFFFFF';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.seatButton,
        isCouple ? styles.coupleSeatButton : styles.singleSeatButton,
        isTaken && styles.seatTaken,
        isHeld && styles.seatHeld,
      ]}
      accessibilityLabel={`${seat.row_label}${seat.seat_number} ${seat.status}`}
    >
      {/* Seat base matching Figma Seat / DuplexSeat */}
      <View
        style={[
          styles.seatBase,
          isCouple ? styles.coupleSeatBase : styles.singleSeatBase,
          { backgroundColor: fillColor },
        ]}
      />
      {/* Seat backrest */}
      <View
        style={[
          styles.seatBack,
          isCouple ? styles.coupleSeatBack : styles.singleSeatBack,
          { backgroundColor: fillColor },
        ]}
      />
      <Text style={styles.seatLabel}>
        {seat.row_label}
        {seat.seat_number}
      </Text>
    </Pressable>
  );
}

export default function SeatSelectionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [seats, setSeats] = useState<ShowtimeSeat[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [activeFormat, setActiveFormat] = useState<string>(PROJECTION_FORMATS[0]);
  const [heldBooking, setHeldBooking] = useState<Booking | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadSeatMap = useCallback(async (): Promise<void> => {
    if (!id) {
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const response = await apiClient.get<{ data: ShowtimeSeat[] }>(
        `/showtimes/${id}/seats`,
      );
      setSeats(response.data.data ?? []);
    } catch (error: any) {
      setErrorMessage(
        error?.response?.data?.message ?? 'تعذر تحميل خريطة المقاعد.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadSeatMap();
  }, [loadSeatMap]);

  // Countdown timer when a 5-minute hold is active
  useEffect(() => {
    if (!heldBooking?.held_until) {
      setSecondsLeft(0);
      return;
    }

    const targetTime = new Date(heldBooking.held_until).getTime();

    const updateTick = () => {
      const diff = Math.max(0, Math.floor((targetTime - Date.now()) / 1000));
      setSecondsLeft(diff);
      if (diff === 0) {
        setHeldBooking(null);
        void loadSeatMap();
      }
    };

    updateTick();
    const interval = setInterval(updateTick, 1000);
    return () => clearInterval(interval);
  }, [heldBooking, loadSeatMap]);

  const rows = useMemo(() => {
    const grouped = new Map<string, ShowtimeSeat[]>();
    seats.forEach((seat) => {
      const rowKey = seat.row_label || 'A';
      const existing = grouped.get(rowKey) ?? [];
      existing.push(seat);
      grouped.set(rowKey, existing);
    });

    return Array.from(grouped.entries()).map(([rowLabel, rowSeats]) => ({
      rowLabel,
      seats: rowSeats.sort((a, b) => a.seat_number - b.seat_number),
    }));
  }, [seats]);

  const selectedSeats = useMemo(
    () => seats.filter((s) => selectedIds.includes(s.seat_id)),
    [seats, selectedIds],
  );

  const totalPrice = useMemo(
    () =>
      selectedSeats.reduce((sum, seat) => sum + Number(seat.price || 0), 0),
    [selectedSeats],
  );

  function toggleSeat(seat: ShowtimeSeat): void {
    if (heldBooking) {
      return;
    }
    setErrorMessage(null);
    setSelectedIds((prev) =>
      prev.includes(seat.seat_id)
        ? prev.filter((item) => item !== seat.seat_id)
        : [...prev, seat.seat_id],
    );
  }

  async function handleHoldSeats(): Promise<void> {
    if (!id || selectedIds.length === 0) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await apiClient.post<{ data: Booking }>(
        `/showtimes/${id}/hold`,
        { seat_ids: selectedIds },
      );

      setHeldBooking(response.data.data);
      await loadSeatMap();
    } catch (error: any) {
      setErrorMessage(
        error?.response?.data?.message ??
          'أحد المقاعد المختارة لم يعد متاحاً. تم تحديث الخريطة.',
      );
      setSelectedIds([]);
      await loadSeatMap();
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleConfirmAndPay(): Promise<void> {
    if (!heldBooking) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await apiClient.post<{ data: Booking }>(
        `/bookings/${heldBooking.uuid}/confirm`,
      );
      const confirmed = response.data.data;

      await setHasUnreadTicket(true);

      router.replace({
        pathname: '/bookings/[uuid]/confirmation',
        params: { uuid: confirmed.uuid },
      });
    } catch (error: any) {
      const message =
        error?.response?.data?.message ??
        'تعذر تأكيد الدفع من المحفظة.';
      setErrorMessage(message);

      if (message.includes('رصيد') || message.toLowerCase().includes('credit')) {
        Alert.alert(
          'الرصيد غير كافٍ',
          'هل تود الانتقال إلى المحفظة لشحن رصيدك قبل انتهاء المهلة؟',
          [
            { text: 'إلغاء', style: 'cancel' },
            {
              text: 'شحن المحفظة',
              onPress: () => router.push('/(tabs)/wallet'),
            },
          ],
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const formattedCountdown = `${String(Math.floor(secondsLeft / 60)).padStart(
    2,
    '0',
  )}:${String(secondsLeft % 60).padStart(2, '0')}`;

  return (
    <SafeAreaView style={styles.root}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </Pressable>
        <Text style={styles.headerTitle}>Select Seats</Text>
        <Pressable style={styles.backButton} onPress={() => void loadSeatMap()}>
          <Ionicons name="refresh" size={18} color="#FFFFFF" />
        </Pressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Projection Format Strip */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.formatsRow}
        >
          {PROJECTION_FORMATS.map((fmt) => {
            const active = fmt === activeFormat;
            return (
              <Pressable
                key={fmt}
                style={styles.formatItem}
                onPress={() => setActiveFormat(fmt)}
              >
                <Text
                  style={[
                    styles.formatText,
                    active && styles.formatTextActive,
                  ]}
                >
                  {fmt}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.divider} />

        {/* Curved Screen Indicator */}
        <View style={styles.screenContainer}>
          <View style={styles.screenArc} />
          <Text style={styles.screenLabel}>SCREEN</Text>
        </View>

        {/* Active 5-minute Hold Banner */}
        {heldBooking ? (
          <View style={styles.holdBanner}>
            <Ionicons name="time-outline" size={18} color="#F97316" />
            <Text style={styles.holdBannerText}>
              تم حجز المقاعد مؤقتاً — أكمل الدفع خلال {formattedCountdown}
            </Text>
          </View>
        ) : null}

        {errorMessage ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{errorMessage}</Text>
          </View>
        ) : null}

        {/* Seat Matrix */}
        {isLoading ? (
          <View style={styles.loaderBox}>
            <ActivityIndicator size="large" color="#FF1D45" />
          </View>
        ) : (
          <View style={styles.matrixWrapper}>
            {rows.map((row) => (
              <View key={row.rowLabel} style={styles.seatRow}>
                <Text style={styles.rowBadge}>{row.rowLabel}</Text>
                <View style={styles.rowSeats}>
                  {row.seats.map((seat) => (
                    <SeatIcon
                      key={seat.id}
                      seat={seat}
                      isSelected={selectedIds.includes(seat.seat_id)}
                      onPress={() => toggleSeat(seat)}
                    />
                  ))}
                </View>
                <Text style={styles.rowBadge}>{row.rowLabel}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Seat Legend */}
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#FFFFFF' }]} />
            <Text style={styles.legendText}>Standard</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#FACC15' }]} />
            <Text style={styles.legendText}>VIP</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#FF1D45' }]} />
            <Text style={styles.legendText}>Selected</Text>
          </View>
          <View style={styles.legendItem}>
            <View
              style={[
                styles.legendDot,
                { backgroundColor: 'rgba(255,255,255,0.28)' },
              ]}
            />
            <Text style={styles.legendText}>Taken</Text>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Sticky Action Bar */}
      <View style={styles.bottomBar}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>
            {heldBooking
              ? `Held Booking (${heldBooking.total_amount} Cr)`
              : selectedSeats.length > 0
                ? `${selectedSeats.length} Seat(s): ${selectedSeats
                    .map((s) => `${s.row_label}${s.seat_number}`)
                    .join(', ')}`
                : 'Select one or more seats'}
          </Text>
          <Text style={styles.summaryPrice}>
            {heldBooking ? heldBooking.total_amount : totalPrice.toFixed(2)} Cr
          </Text>
        </View>

        {heldBooking ? (
          <Pressable
            style={[styles.ctaButton, isSubmitting && styles.ctaDisabled]}
            disabled={isSubmitting}
            onPress={() => void handleConfirmAndPay()}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="wallet-outline" size={20} color="#FFFFFF" />
                <Text style={styles.ctaText}>
                  Confirm & Pay | {heldBooking.total_amount} Cr
                </Text>
              </>
            )}
          </Pressable>
        ) : (
          <Pressable
            style={[
              styles.ctaButton,
              (selectedSeats.length === 0 || isSubmitting) &&
                styles.ctaDisabled,
            ]}
            disabled={selectedSeats.length === 0 || isSubmitting}
            onPress={() => void handleHoldSeats()}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="ticket-outline" size={20} color="#FFFFFF" />
                <Text style={styles.ctaText}>
                  {selectedSeats.length > 0
                    ? `Buy Tickets | ${totalPrice.toFixed(2)} Cr`
                    : 'Choose Seats'}
                </Text>
              </>
            )}
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 10,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#14141C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 150,
    gap: 16,
  },
  formatsRow: {
    gap: 12,
    paddingVertical: 4,
  },
  formatItem: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  formatText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '400',
  },
  formatTextActive: {
    color: '#FF1D45',
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  screenContainer: {
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 8,
    gap: 8,
  },
  screenArc: {
    width: '86%',
    height: 12,
    borderTopWidth: 3,
    borderColor: '#FFFFFF',
    borderTopLeftRadius: 120,
    borderTopRightRadius: 120,
    shadowColor: '#38BDF8',
    shadowOpacity: 0.7,
    shadowRadius: 10,
  },
  screenLabel: {
    color: '#6E6E80',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 3,
  },
  holdBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(249, 115, 22, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(249, 115, 22, 0.45)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  holdBannerText: {
    color: '#FDBA74',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  errorBanner: {
    backgroundColor: 'rgba(255, 29, 69, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 29, 69, 0.45)',
    borderRadius: 12,
    padding: 12,
  },
  errorBannerText: {
    color: '#FF8A9E',
    fontSize: 13,
    textAlign: 'center',
  },
  loaderBox: {
    paddingVertical: 64,
    alignItems: 'center',
  },
  matrixWrapper: {
    alignItems: 'center',
    gap: 16,
    paddingVertical: 12,
  },
  seatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowBadge: {
    color: '#6E6E80',
    fontSize: 12,
    fontWeight: '700',
    width: 16,
    textAlign: 'center',
  },
  rowSeats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
  },
  seatButton: {
    height: 36,
    alignItems: 'center',
    justifyContent: 'flex-start',
    position: 'relative',
  },
  singleSeatButton: {
    width: 30,
  },
  coupleSeatButton: {
    width: 54,
  },
  seatTaken: {
    opacity: 0.28,
  },
  seatHeld: {
    opacity: 0.72,
  },
  seatBase: {
    position: 'absolute',
    top: 10,
    height: 14,
    borderRadius: 4,
  },
  singleSeatBase: {
    width: 26,
  },
  coupleSeatBase: {
    width: 50,
  },
  seatBack: {
    position: 'absolute',
    top: 2,
    height: 17,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#000000',
  },
  singleSeatBack: {
    width: 19,
  },
  coupleSeatBack: {
    width: 42,
  },
  seatLabel: {
    position: 'absolute',
    bottom: 0,
    color: '#8E8EA0',
    fontSize: 9,
    fontWeight: '600',
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    color: '#A5A5B5',
    fontSize: 12,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#14141C',
    borderTopWidth: 1,
    borderTopColor: '#232332',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 28,
    gap: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    color: '#A5A5B5',
    fontSize: 13,
    flex: 1,
  },
  summaryPrice: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  ctaButton: {
    backgroundColor: '#FF1D45',
    borderRadius: 80,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#FF1D45',
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 6,
  },
  ctaDisabled: {
    backgroundColor: '#2A2A3A',
    shadowOpacity: 0,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
