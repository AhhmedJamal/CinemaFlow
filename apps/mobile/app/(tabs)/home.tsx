import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Image,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { apiClient } from '../../src/api/client';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.72;

interface MovieItem {
  id: number;
  title: string;
  synopsis: string | null;
  duration_minutes: number;
  rating: string | number | null;
  poster_url: string | null;
  is_now_showing: boolean;
  showtimes?: Array<{ id: number; starts_at: string }>;
}

export default function HomeMoviesScreen() {
  const [activeTab, setActiveTab] = useState<'now_showing' | 'coming_soon'>('now_showing');
  const [movies, setMovies] = useState<MovieItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadMovies = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const response = await apiClient.get<{ data: MovieItem[] }>(
        `/movies?tab=${activeTab}`,
      );
      setMovies(response.data.data ?? []);
    } catch (error: any) {
      setErrorMessage(
        error?.response?.data?.message ?? 'تعذر تحميل قائمة الأفلام.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    void loadMovies();
  }, [loadMovies]);

  function handleOpenMovie(movie: MovieItem): void {
    router.push({
      pathname: '/movies/[id]',
      params: { id: String(movie.id) },
    });
  }

  function renderMovieCard({ item }: { item: MovieItem }) {
    const hours = Math.floor(item.duration_minutes / 60);
    const mins = item.duration_minutes % 60;

    return (
      <Pressable style={styles.movieCard} onPress={() => handleOpenMovie(item)}>
        <Image
          source={{
            uri:
              item.poster_url ||
              'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
          }}
          style={styles.poster}
          resizeMode="cover"
        />

        <View style={styles.metaRow}>
          <Text style={styles.metaText}>{`${hours}h ${mins}m`}</Text>
          <Text style={styles.ratingText}>★ {item.rating ?? '8.5'}</Text>
        </View>

        <Text style={styles.movieTitle} numberOfLines={1}>
          {item.title}
        </Text>

        <View style={styles.tagsRow}>
          <Text style={styles.tag}>Sci-Fi</Text>
          <Text style={styles.tag}>IMAX</Text>
          <Text style={styles.tag}>Action</Text>
        </View>
      </Pressable>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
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

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#FF1E42" />
        </View>
      ) : errorMessage ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      ) : (
        <FlatList
          data={movies}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderMovieCard}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={CARD_WIDTH + 18}
          decelerationRate="fast"
          contentContainerStyle={styles.carouselContent}
          ListEmptyComponent={
            <Text style={styles.emptyText}>لا توجد أفلام في هذا القسم حاليًا.</Text>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0D12', paddingTop: 14 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  segmentWrapper: {
    flexDirection: 'row',
    alignSelf: 'center',
    backgroundColor: '#1B1B26',
    borderRadius: 24,
    padding: 4,
    marginBottom: 22,
  },
  segmentButton: {
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: 20,
  },
  segmentButtonActive: {
    backgroundColor: '#FFFFFF',
  },
  segmentText: {
    color: '#A5A5B5',
    fontSize: 13,
    fontWeight: '700',
  },
  segmentTextActive: {
    color: '#0D0D12',
  },
  carouselContent: {
    paddingHorizontal: (width - CARD_WIDTH) / 2,
    alignItems: 'center',
    gap: 18,
  },
  movieCard: {
    width: CARD_WIDTH,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 14,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  poster: {
    width: '100%',
    height: 360,
    borderRadius: 22,
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '70%',
    marginBottom: 6,
  },
  metaText: { color: '#6E6E80', fontSize: 12, fontWeight: '600' },
  ratingText: { color: '#F59E0B', fontSize: 12, fontWeight: '700' },
  movieTitle: {
    color: '#111118',
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 10,
  },
  tagsRow: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  tag: {
    borderWidth: 1,
    borderColor: '#E2E2EC',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    fontSize: 11,
    color: '#555568',
  },
  errorText: { color: '#FF5A6E', fontSize: 14 },
  emptyText: { color: '#8E8EA0', fontSize: 15, marginTop: 40 },
});