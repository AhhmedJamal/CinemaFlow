import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { apiClient } from '../../src/api/client';
import { setHasUnreadTicket } from '../../src/storage/tokenStorage';
import { Booking, BookingStatus } from '../../src/types/cinema';

const FALLBACK_POSTER =
  'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg';

const STATUS_FILTERS: Array<{ key: 'all' | BookingStatus; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'held', label: 'Held' },
  { key: 'cancelled', label: 'Cancelled' },
];

function getStatusBadgeStyle(status: BookingStatus) {
  switch (status) {
    case 'confirmed':
      return { bg: 'rgba(34, 197, 94, 0.16)', text: '#4ADE80', label: 'Confirmed' };
    case 'held':
      return { bg: 'rgba(249, 115, 22, 0.16)', text: '#FDBA74', label: 'Held' };
    case 'cancelled':
      return { bg: 'rgba(110, 110, 128, 0.2)', text: '#A5A5B5', label: 'Cancelled' };
    default:
      return { bg: 'rgba(110, 110, 128, 0.2)', text: '#8E8EA0', label: 'Expired' };
  }
}

export default function BookingsScreen() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filter, setFilter] = useState<'all' | BookingStatus>('all');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [actingUuid, setActingUuid] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadBookings = useCallback(async (refresh = false): Promise<void> => {
    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setErrorMessage(null);

    try {
      const response = await apiClient.get<{ data: Booking[] }>('/bookings');
      setBookings(response.data.data ?? []);
    } catch (error: any) {
      setErrorMessage(
        error?.response?.data?.message ?? 'تعذر تحميل التذاكر.',
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void setHasUnreadTicket(false);
      void loadBookings(false);
    }, [loadBookings]),
  );

  async function handleConfirmBooking(booking: Booking): Promise<void> {
    setActingUuid(booking.uuid);
    try {
      await apiClient.post(`/bookings/${booking.uuid}/confirm`);
      router.push({
        pathname: '/bookings/[uuid]/confirmation',
        params: { uuid: booking.uuid },
      });
    } catch (error: any) {
      Alert.alert(
        'تعذر التأكيد',
        error?.response?.data?.message ?? 'تأكد من الرصيد أو صلاحية الحجز.',
      );
    } finally {
      setActingUuid(null);
    }
  }

  function confirmCancelBooking(booking: Booking): void {
    Alert.alert(
      'إلغاء الحجز',
      'سيتم تطبيق سياسة الاسترداد (100% قبل 3 ساعات، 50% قبل 1-3 ساعات، 0% أقل من ساعة). هل تريد المتابعة؟',
      [
        { text: 'تراجع', style: 'cancel' },
        {
          text: 'تأكيد الإلغاء',
          style: 'destructive',
          onPress: () => void handleCancelBooking(booking),
        },
      ],
    );
  }

  async function handleCancelBooking(booking: Booking): Promise<void> {
    setActingUuid(booking.uuid);
    try {
      await apiClient.patch(`/bookings/${booking.uuid}/cancel`);
      await loadBookings(false);
    } catch (error: any) {
      Alert.alert(
        'تعذر الإلغاء',
        error?.response?.data?.message ?? 'لا يمكن إلغاء هذا الحجز حالياً.',
      );
    } finally {
      setActingUuid(null);
    }
  }

  const filteredBookings =
    filter === 'all'
      ? bookings
      : bookings.filter((b) => b.status === filter);

  function renderBookingCard({ item }: { item: Booking }) {
    const badge = getStatusBadgeStyle(item.status);
    const seatNames =
      item.seats?.map((s) => `${s.row_label}${s.seat_number}`).join(', ') ||
      '—';
    const isBusy = actingUuid === item.uuid;
    const showtimeLabel = item.showtime?.starts_at
      ? new Date(item.showtime.starts_at).toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })
      : '';

    return (
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <Image
            source={{ uri: item.showtime?.poster_url || FALLBACK_POSTER }}
            style={styles.posterThumb}
          />
          <View style={styles.cardInfo}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.movieTitle} numberOfLines={1}>
                {item.showtime?.movie_title ?? 'Cinema Ticket'}
              </Text>
              <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                <Text style={[styles.badgeText, { color: badge.text }]}>
                  {badge.label}
                </Text>
              </View>
            </View>

            <Text style={styles.metaLine} numberOfLines={1}>
              {item.showtime?.cinema_name ?? 'CinemaFlow'} •{' '}
              {item.showtime?.hall_name ?? 'Hall'}
            </Text>
            <Text style={styles.metaLine}>{showtimeLabel}</Text>
            <Text style={styles.seatsLine}>Seats: {seatNames}</Text>

            <View style={styles.priceRow}>
              <Text style={styles.amountText}>{item.total_amount} Cr</Text>
              {Number(item.refunded_amount) > 0 ? (
                <Text style={styles.refundText}>
                  Refunded: {item.refunded_amount} Cr
                </Text>
              ) : null}
            </View>
          </View>
        </View>

        <View style={styles.actionsRow}>
          {item.status === 'confirmed' ? (
            <>
              <Pressable
                style={styles.primaryAction}
                onPress={() =>
                  router.push({
                    pathname: '/bookings/[uuid]/ticket',
                    params: { uuid: item.uuid },
                  })
                }
              >
                <Ionicons name="qr-code-outline" size={16} color="#FFFFFF" />
                <Text style={styles.primaryActionText}>QR Ticket</Text>
              </Pressable>

              <Pressable
                style={styles.secondaryAction}
                disabled={isBusy}
                onPress={() => confirmCancelBooking(item)}
              >
                <Text style={styles.secondaryActionText}>Cancel</Text>
              </Pressable>
            </>
          ) : null}

          {item.status === 'held' ? (
            <Pressable
              style={styles.primaryAction}
              disabled={isBusy}
              onPress={() => void handleConfirmBooking(item)}
            >
              {isBusy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryActionText}>Confirm & Pay</Text>
              )}
            </Pressable>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Tickets</Text>
        <Pressable
          style={styles.walletPill}
          onPress={() => router.push('/(tabs)/wallet')}
        >
          <Ionicons name="wallet-outline" size={16} color="#FF1D45" />
          <Text style={styles.walletPillText}>Wallet</Text>
        </Pressable>
      </View>

      <View style={styles.filtersRow}>
        {STATUS_FILTERS.map((f) => {
          const active = f.key === filter;
          return (
            <Pressable
              key={f.key}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setFilter(f.key)}
            >
              <Text
                style={[styles.filterText, active && styles.filterTextActive]}
              >
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#FF1D45" />
        </View>
      ) : errorMessage ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{errorMessage}</Text>
          <Pressable
            style={styles.retryButton}
            onPress={() => void loadBookings(false)}
          >
            <Text style={styles.retryText}>إعادة المحاولة</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={filteredBookings}
          keyExtractor={(item) => item.uuid}
          renderItem={renderBookingCard}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void loadBookings(true)}
              tintColor="#FF1D45"
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="ticket-outline" size={44} color="#6E6E80" />
              <Text style={styles.emptyText}>لا توجد تذاكر في هذا القسم.</Text>
              <Pressable
                style={styles.retryButton}
                onPress={() => router.push('/(tabs)/home')}
              >
                <Text style={styles.retryText}>استعرض الأفلام</Text>
              </Pressable>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D0D12',
    paddingTop: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 14,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
  },
  walletPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#14141C',
    borderWidth: 1,
    borderColor: '#262636',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  walletPillText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  filtersRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
    marginBottom: 14,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#14141C',
    borderWidth: 1,
    borderColor: '#262636',
  },
  filterChipActive: {
    backgroundColor: '#FF1D45',
    borderColor: '#FF1D45',
  },
  filterText: {
    color: '#A5A5B5',
    fontSize: 12,
    fontWeight: '600',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 14,
  },
  card: {
    backgroundColor: '#14141C',
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: '#232332',
    gap: 12,
  },
  cardTop: {
    flexDirection: 'row',
    gap: 12,
  },
  posterThumb: {
    width: 70,
    height: 98,
    borderRadius: 12,
    backgroundColor: '#1E1E2A',
  },
  cardInfo: {
    flex: 1,
    gap: 4,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  movieTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  metaLine: {
    color: '#A5A5B5',
    fontSize: 12,
  },
  seatsLine: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 2,
  },
  amountText: {
    color: '#FF1D45',
    fontSize: 14,
    fontWeight: '700',
  },
  refundText: {
    color: '#4ADE80',
    fontSize: 12,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FF1D45',
    borderRadius: 999,
    paddingVertical: 11,
  },
  primaryActionText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryAction: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#343448',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryActionText: {
    color: '#A5A5B5',
    fontSize: 13,
    fontWeight: '600',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 14,
  },
  errorText: {
    color: '#FF6B85',
    fontSize: 14,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#FF1D45',
    borderRadius: 999,
    paddingHorizontal: 22,
    paddingVertical: 11,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  emptyBox: {
    alignItems: 'center',
    paddingTop: 64,
    gap: 14,
  },
  emptyText: {
    color: '#8E8EA0',
    fontSize: 15,
  },
});
