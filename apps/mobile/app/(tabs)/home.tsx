import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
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
import { router } from 'expo-router';
import { apiClient } from '../../src/api/client';
import { Movie } from '../../src/types/cinema';

const { width } = Dimensions.get('window');
const CARD_WIDTH = Math.min(286, width * 0.73);
const CARD_GAP = 18;
const SNAP_INTERVAL = CARD_WIDTH + CARD_GAP;

const AMBIENT_GLOW_PALETTE = ['#FF1D45', '#38BDF8', '#7C3AED', '#F59E0B'];
const FALLBACK_POSTER =
  'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg';

function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}m`;
}

function formatDateLabel(dateValue: string | null | undefined): string {
  if (!dateValue) {
    return 'Today';
  }
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) {
    return dateValue;
  }
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function HomeMoviesScreen() {
  const [activeTab, setActiveTab] = useState<'now_showing' | 'coming_soon'>('now_showing');
  const [movies, setMovies] = useState<Movie[]>([]);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadMovies = useCallback(
    async (refresh = false): Promise<void> => {
      if (refresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setErrorMessage(null);

      try {
        const response = await apiClient.get<{ data: Movie[] }>(
          `/movies?tab=${activeTab}`,
        );
        const list = response.data.data ?? [];
        setMovies(list);
        setActiveIndex(0);
      } catch (error: any) {
        setErrorMessage(
          error?.response?.data?.message ?? 'تعذر تحميل قائمة الأفلام.',
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [activeTab],
  );

  useEffect(() => {
    void loadMovies(false);
  }, [loadMovies]);

  const onViewableItemsChanged = useRef(
    ({
      viewableItems,
    }: {
      viewableItems: Array<{ isViewable: boolean; index?: number | null }>;
    }) => {
      const firstVisible = viewableItems.find((item) => item.isViewable);
      if (firstVisible && typeof firstVisible.index === 'number') {
        setActiveIndex(firstVisible.index);
      }
    },
  ).current;

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 60,
  }).current;

  const activeMovie = movies[activeIndex] ?? movies[0] ?? null;
  const glowColor =
    AMBIENT_GLOW_PALETTE[activeIndex % AMBIENT_GLOW_PALETTE.length];

  function handleOpenMovie(movie: Movie): void {
    router.push({
      pathname: '/movies/[id]',
      params: { id: String(movie.id) },
    });
  }

  function renderMovieCard({ item, index }: { item: Movie; index: number }) {
    const isFocused = index === activeIndex;
    const tags = [
      item.showtimes && item.showtimes.length > 0 ? 'IMAX' : 'Cinema',
      item.is_now_showing ? 'Now Showing' : 'Soon',
      item.duration_minutes > 140 ? 'Epic' : 'Feature',
    ];

    return (
      <Pressable
        style={[
          styles.movieCard,
          !isFocused && styles.movieCardSecondary,
        ]}
        onPress={() => handleOpenMovie(item)}
      >
        <Image
          source={{ uri: item.poster_url || FALLBACK_POSTER }}
          style={styles.poster}
          resizeMode="cover"
        />

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Ionicons name="time-outline" size={14} color="#6E6E80" />
            <Text style={styles.metaText}>
              {formatDuration(item.duration_minutes)}
            </Text>
          </View>

          <View style={styles.metaItem}>
            <Ionicons name="star" size={14} color="#F59E0B" />
            <Text style={styles.ratingText}>
              {item.rating !== null && item.rating !== undefined
                ? Number(item.rating).toFixed(1)
                : '8.5'}
            </Text>
          </View>
        </View>

        <Text style={styles.movieTitle} numberOfLines={1}>
          {item.title}
        </Text>

        <View style={styles.tagsRow}>
          {tags.map((tag) => (
            <View key={tag} style={styles.tag}>
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
        </View>
      </Pressable>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Dynamic poster-inspired ambient glow */}
      <View
        pointerEvents="none"
        style={[styles.ambientGlowTop, { backgroundColor: glowColor }]}
      />
      <View pointerEvents="none" style={styles.ambientGlowScrim} />

      <View style={styles.segmentWrapper}>
        <Pressable
          style={[
            styles.segmentButton,
            activeTab === 'now_showing' && styles.segmentButtonActive,
          ]}
          onPress={() => setActiveTab('now_showing')}
        >
          <Text
            style={[
              styles.segmentText,
              activeTab === 'now_showing' && styles.segmentTextActive,
            ]}
          >
            Now Showing
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.segmentButton,
            activeTab === 'coming_soon' && styles.segmentButtonActive,
          ]}
          onPress={() => setActiveTab('coming_soon')}
        >
          <Text
            style={[
              styles.segmentText,
              activeTab === 'coming_soon' && styles.segmentTextActive,
            ]}
          >
            Coming Soon
          </Text>
        </Pressable>
      </View>

      {activeMovie ? (
        <View style={styles.heroHeader}>
          <Text style={styles.heroEyebrow}>
            {activeMovie.showtimes?.[0]?.starts_at
              ? formatDateLabel(activeMovie.showtimes[0].starts_at)
              : formatDateLabel(activeMovie.release_date)}
          </Text>
          <Text style={styles.heroMovieName} numberOfLines={1}>
            {activeMovie.title}
          </Text>
          <View style={styles.heroDivider} />
        </View>
      ) : null}

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#FF1D45" />
        </View>
      ) : errorMessage ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{errorMessage}</Text>
          <Pressable
            style={styles.retryButton}
            onPress={() => void loadMovies(false)}
          >
            <Text style={styles.retryText}>إعادة المحاولة</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={movies}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderMovieCard}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={SNAP_INTERVAL}
          decelerationRate="fast"
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          contentContainerStyle={styles.carouselContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void loadMovies(true)}
              tintColor="#FF1D45"
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="film-outline" size={40} color="#6E6E80" />
              <Text style={styles.emptyText}>
                لا توجد أفلام في هذا القسم حالياً.
              </Text>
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
  ambientGlowTop: {
    position: 'absolute',
    top: -120,
    left: -40,
    right: -40,
    height: 460,
    borderRadius: 260,
    opacity: 0.28,
  },
  ambientGlowScrim: {
    position: 'absolute',
    top: 160,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(13, 13, 18, 0.72)',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    gap: 14,
  },
  segmentWrapper: {
    flexDirection: 'row',
    alignSelf: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 80,
    padding: 4,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  segmentButton: {
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: 80,
  },
  segmentButtonActive: {
    backgroundColor: '#FFFFFF',
  },
  segmentText: {
    color: '#D4D4E0',
    fontSize: 13,
    fontWeight: '600',
  },
  segmentTextActive: {
    color: '#050505',
    fontWeight: '700',
  },
  heroHeader: {
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 24,
    gap: 4,
  },
  heroEyebrow: {
    color: 'rgba(255, 255, 255, 0.72)',
    fontSize: 12,
    fontWeight: '500',
  },
  heroMovieName: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  heroDivider: {
    width: 24,
    height: 2,
    borderRadius: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    marginTop: 4,
  },
  carouselContent: {
    paddingHorizontal: (width - CARD_WIDTH) / 2,
    alignItems: 'center',
    gap: CARD_GAP,
    paddingBottom: 24,
  },
  movieCard: {
    width: CARD_WIDTH,
    backgroundColor: '#FFFFFF',
    borderRadius: 36,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 10,
  },
  movieCardSecondary: {
    opacity: 0.82,
    transform: [{ scale: 0.93 }],
  },
  poster: {
    width: '100%',
    height: 310,
    borderRadius: 28,
    marginBottom: 14,
    backgroundColor: '#1C1C26',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '82%',
    marginBottom: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    color: '#44464F',
    fontSize: 12,
    fontWeight: '600',
  },
  ratingText: {
    color: '#1E1F22',
    fontSize: 12,
    fontWeight: '700',
  },
  movieTitle: {
    color: '#1E1F22',
    fontSize: 20,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  tagsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 4,
  },
  tag: {
    borderWidth: 1,
    borderColor: '#D6D6E2',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  tagText: {
    fontSize: 10,
    color: '#555568',
    fontWeight: '500',
  },
  errorText: {
    color: '#FF5A6E',
    fontSize: 14,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#FF1D45',
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 999,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  emptyBox: {
    width: CARD_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    gap: 12,
  },
  emptyText: {
    color: '#8E8EA0',
    fontSize: 15,
    textAlign: 'center',
  },
});
