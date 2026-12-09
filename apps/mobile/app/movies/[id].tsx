import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { apiClient } from '../../src/api/client';
import { InlineVideoPlayer } from '../../src/components/InlineVideoPlayer';
import { CastMember, Movie, Showtime } from '../../src/types/cinema';

const FALLBACK_POSTER =
  'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg';

function formatRuntime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}m`;
}

function formatShowtimeSlot(isoDate: string): { date: string; time: string } {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return { date: 'Today', time: isoDate };
  }
  return {
    date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    time: date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }),
  };
}

function normalizeCast(cast: Movie['cast']): CastMember[] {
  if (!Array.isArray(cast) || cast.length === 0) {
    return [];
  }

  return cast.map((entry) =>
    typeof entry === 'string'
      ? { name: entry }
      : {
          name: entry.name,
          character: entry.character,
          profile_url: entry.profile_url,
        },
  );
}

export default function MovieDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [movie, setMovie] = useState<Movie | null>(null);
  const [relatedMovies, setRelatedMovies] = useState<Movie[]>([]);
  const [selectedShowtimeId, setSelectedShowtimeId] = useState<number | null>(null);
  const [isBookmarked, setIsBookmarked] = useState<boolean>(false);
  const [activeVideo, setActiveVideo] = useState<{
    title: string;
    subtitle: string;
    url: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadMovieDetails = useCallback(async (): Promise<void> => {
    if (!id) {
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const [detailRes, listRes] = await Promise.all([
        apiClient.get<{ data: Movie }>(`/movies/${id}`),
        apiClient.get<{ data: Movie[] }>('/movies?tab=now_showing'),
      ]);

      const loadedMovie = detailRes.data.data;
      setMovie(loadedMovie);

      const showtimes = loadedMovie.showtimes ?? [];
      if (showtimes.length > 0) {
        setSelectedShowtimeId(showtimes[0].id);
      }

      const others = (listRes.data.data ?? []).filter(
        (m) => String(m.id) !== String(id),
      );
      setRelatedMovies(others.slice(0, 6));
    } catch (error: any) {
      setErrorMessage(
        error?.response?.data?.message ?? 'تعذر تحميل تفاصيل الفيلم.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadMovieDetails();
  }, [loadMovieDetails]);

  function handleBuyTickets(): void {
    const targetShowtimeId =
      selectedShowtimeId ?? movie?.showtimes?.[0]?.id ?? null;

    if (!targetShowtimeId) {
      return;
    }

    router.push({
      pathname: '/showtimes/[id]/seats',
      params: { id: String(targetShowtimeId) },
    });
  }

  function handleWatchTrailer(): void {
    if (!movie?.trailer_url) {
      Alert.alert('تنبيه', 'لا يوجد إعلان فيديو متاح لهذا الفيلم حالياً.');
      return;
    }

    setActiveVideo({
      title: movie.title,
      subtitle: 'Official Trailer',
      url: movie.trailer_url,
    });
  }

  function handleWatchFullMovie(): void {
    if (movie?.stream_url) {
      setActiveVideo({
        title: movie.title,
        subtitle: 'Full Movie Stream',
        url: movie.stream_url,
      });
      return;
    }

    Alert.alert(
      'الفيلم الكامل غير متوفر بعد',
      'TMDB يوفر الإعلانات التشويقية فقط؛ يمكنك رفع رابط البث المرخص في حقل stream_url بقاعدة البيانات أو مشاهدة الإعلان الآن.',
      [
        { text: 'إغلاق', style: 'cancel' },
        ...(movie?.trailer_url
          ? [{ text: 'مشاهدة الإعلان', onPress: handleWatchTrailer }]
          : []),
      ],
    );
  }

  if (isLoading) {
    return (
      <View style={styles.centeredScreen}>
        <ActivityIndicator size="large" color="#FF1D45" />
      </View>
    );
  }

  if (errorMessage || !movie) {
    return (
      <View style={styles.centeredScreen}>
        <Text style={styles.errorText}>
          {errorMessage ?? 'لم يتم العثور على الفيلم.'}
        </Text>
        <View style={styles.errorActions}>
          <Pressable style={styles.secondaryPill} onPress={() => router.back()}>
            <Text style={styles.secondaryPillText}>رجوع</Text>
          </Pressable>
          <Pressable
            style={styles.primaryPillSmall}
            onPress={() => void loadMovieDetails()}
          >
            <Text style={styles.primaryPillSmallText}>إعادة المحاولة</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const showtimes: Showtime[] = movie.showtimes ?? [];
  const selectedShowtime =
    showtimes.find((s) => s.id === selectedShowtimeId) ?? showtimes[0] ?? null;
  const castList = normalizeCast(movie.cast);
  const ratingText =
    movie.rating !== null && movie.rating !== undefined
      ? Number(movie.rating).toFixed(1)
      : '8.5';

  const genreBadges = [
    movie.is_now_showing ? 'Now Showing' : 'Coming Soon',
    showtimes[0]?.hall?.name?.includes('IMAX') ? 'IMAX' : 'Cinema',
    formatRuntime(movie.duration_minutes),
  ];

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Poster / Backdrop OR In-Place Inline Video Player */}
        <View style={styles.heroContainer}>
          {activeVideo ? (
            <InlineVideoPlayer
              title={activeVideo.title}
              subtitle={activeVideo.subtitle}
              url={activeVideo.url}
              onClose={() => setActiveVideo(null)}
            />
          ) : (
            <>
              <Image
                source={{
                  uri: movie.backdrop_url || movie.poster_url || FALLBACK_POSTER,
                }}
                style={styles.heroImage}
                resizeMode="cover"
              />
              <View style={styles.heroTopOverlay} />
              <View style={styles.heroBottomFade} />

              {/* Floating Header (Back + Bookmark) */}
              <View style={styles.floatingHeader}>
                <Pressable
                  style={styles.circleButton}
                  onPress={() => router.back()}
                  accessibilityLabel="Back"
                >
                  <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
                </Pressable>

                <Pressable
                  style={[
                    styles.circleButton,
                    isBookmarked && styles.circleButtonBookmarked,
                  ]}
                  onPress={() => setIsBookmarked((prev) => !prev)}
                  accessibilityLabel="Save movie"
                >
                  <Ionicons
                    name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
                    size={20}
                    color={isBookmarked ? '#FF1D45' : '#FFFFFF'}
                  />
                </Pressable>
              </View>

              {movie.trailer_url || movie.stream_url ? (
                <Pressable
                  style={styles.heroPlayButton}
                  onPress={
                    movie.stream_url ? handleWatchFullMovie : handleWatchTrailer
                  }
                  accessibilityLabel="Play video"
                >
                  <Ionicons name="play" size={26} color="#FFFFFF" style={{ marginLeft: 3 }} />
                </Pressable>
              ) : null}
            </>
          )}
        </View>

        <View style={styles.body}>
          {/* Title & Rating */}
          <View style={styles.titleRow}>
            <View style={styles.titleColumn}>
              <Text style={styles.movieTitle}>{movie.title}</Text>
              <Text style={styles.movieSubtitle}>
                {selectedShowtime?.hall?.cinema?.name ?? 'CinemaFlow Experience'}
              </Text>
            </View>

            <View style={styles.ratingBadge}>
              <Ionicons name="star" size={18} color="#F59E0B" />
              <Text style={styles.ratingValue}>{ratingText}</Text>
            </View>
          </View>

          {/* Genre / Tag Pills */}
          <View style={styles.tagsRow}>
            {genreBadges.map((badge) => (
              <View key={badge} style={styles.genrePill}>
                <Text style={styles.genrePillText}>{badge}</Text>
              </View>
            ))}
          </View>

          {/* In-app Video Playback Actions (Trailer + Full Movie) */}
          <View style={styles.playbackActionsRow}>
            <Pressable
              style={[
                styles.trailerActionButton,
                !movie.trailer_url && styles.actionDisabled,
              ]}
              onPress={handleWatchTrailer}
            >
              <Ionicons name="play-circle-outline" size={18} color="#FFFFFF" />
              <Text style={styles.trailerActionText}>Watch Trailer</Text>
            </Pressable>

            <Pressable
              style={[
                styles.fullMovieActionButton,
                !movie.stream_url && styles.fullMovieOutlineOnly,
              ]}
              onPress={handleWatchFullMovie}
            >
              <Ionicons name="film-outline" size={18} color="#FFFFFF" />
              <Text style={styles.fullMovieActionText}>
                {movie.stream_url ? 'Watch Full Movie' : 'Full Movie (Soon)'}
              </Text>
            </Pressable>
          </View>

          {/* 3-Column Metrics Row between dividers (Figma Ranking 1:1374) */}
          <View style={styles.divider} />
          <View style={styles.statsRow}>
            <View style={styles.statBlock}>
              <Text style={styles.statValue}>{ratingText} / 10</Text>
              <Text style={styles.statLabel}>Rating</Text>
            </View>
            <View style={styles.statBlock}>
              <Text style={styles.statValue}>
                {formatRuntime(movie.duration_minutes)}
              </Text>
              <Text style={styles.statLabel}>Duration</Text>
            </View>
            <View style={styles.statBlock}>
              <Text style={styles.statValue}>
                {showtimes.length > 0 ? `${showtimes.length} Slots` : 'Soon'}
              </Text>
              <Text style={styles.statLabel}>Showtimes</Text>
            </View>
          </View>
          <View style={styles.divider} />

          {/* Cast Strip (Figma 1:1387) */}
          {castList.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionHeading}>Cast</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.castRow}
              >
                {castList.map((member, index) => (
                  <View key={`${member.name}-${index}`} style={styles.castCard}>
                    {member.profile_url ? (
                      <Image
                        source={{ uri: member.profile_url }}
                        style={styles.castAvatar}
                      />
                    ) : (
                      <View style={styles.castAvatarFallback}>
                        <Text style={styles.castInitials}>
                          {member.name.slice(0, 2).toUpperCase()}
                        </Text>
                      </View>
                    )}
                    <Text style={styles.castName} numberOfLines={1}>
                      {member.name}
                    </Text>
                    {member.character ? (
                      <Text style={styles.castRole} numberOfLines={1}>
                        {member.character}
                      </Text>
                    ) : null}
                  </View>
                ))}
              </ScrollView>
            </View>
          ) : null}

          {/* Storyline / Synopsis */}
          <View style={styles.section}>
            <Text style={styles.sectionHeading}>Storyline</Text>
            <Text style={styles.synopsisText}>
              {movie.synopsis ||
                'استمتع بمشاهدة هذا الفيلم على شاشات CinemaFlow بأعلى جودة صوت وصورة.'}
            </Text>
          </View>

          {/* Showtimes Selector */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionHeading}>Available Showtimes</Text>
              {selectedShowtime ? (
                <Text style={styles.priceHint}>
                  From {selectedShowtime.base_price} Cr
                </Text>
              ) : null}
            </View>

            {showtimes.length === 0 ? (
              <View style={styles.noShowtimesCard}>
                <Text style={styles.noShowtimesText}>
                  لا توجد حفلات مجدولة لهذا الفيلم حالياً.
                </Text>
              </View>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.showtimesRow}
              >
                {showtimes.map((slot) => {
                  const formatted = formatShowtimeSlot(slot.starts_at);
                  const active = slot.id === selectedShowtime?.id;
                  return (
                    <Pressable
                      key={slot.id}
                      style={[
                        styles.showtimeChip,
                        active && styles.showtimeChipActive,
                      ]}
                      onPress={() => setSelectedShowtimeId(slot.id)}
                    >
                      <Text
                        style={[
                          styles.showtimeDate,
                          active && styles.showtimeTextActive,
                        ]}
                      >
                        {formatted.date}
                      </Text>
                      <Text
                        style={[
                          styles.showtimeTime,
                          active && styles.showtimeTextActive,
                        ]}
                      >
                        {formatted.time}
                      </Text>
                      <Text
                        style={[
                          styles.showtimeHall,
                          active && styles.showtimeTextActive,
                        ]}
                        numberOfLines={1}
                      >
                        {slot.hall?.name ?? 'Main Hall'}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </View>

          {/* More Like This (Figma 1:6621) */}
          {relatedMovies.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionHeading}>More like this</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.relatedRow}
              >
                {relatedMovies.map((item) => (
                  <Pressable
                    key={item.id}
                    style={styles.relatedCard}
                    onPress={() =>
                      router.replace({
                        pathname: '/movies/[id]',
                        params: { id: String(item.id) },
                      })
                    }
                  >
                    <Image
                      source={{ uri: item.poster_url || FALLBACK_POSTER }}
                      style={styles.relatedPoster}
                    />
                    <Text style={styles.relatedTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Sticky Buy Tickets CTA matching Figma 1:14893 */}
      <View style={styles.stickyFooter}>
        <Pressable
          style={[
            styles.buyTicketsButton,
            showtimes.length === 0 && styles.buyTicketsButtonDisabled,
          ]}
          disabled={showtimes.length === 0}
          onPress={handleBuyTickets}
        >
          <Ionicons name="ticket-outline" size={22} color="#FFFFFF" />
          <Text style={styles.buyTicketsText}>
            {showtimes.length > 0 ? 'Buy Tickets' : 'Coming Soon'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000000',
  },
  centeredScreen: {
    flex: 1,
    backgroundColor: '#0D0D12',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  heroContainer: {
    width: '100%',
    height: 310,
    position: 'relative',
    backgroundColor: '#14141C',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    overflow: 'hidden',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroTopOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 110,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  heroBottomFade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 110,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  floatingHeader: {
    position: 'absolute',
    top: 48,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  circleButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(13, 13, 18, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleButtonBookmarked: {
    borderColor: 'rgba(255, 29, 69, 0.65)',
    backgroundColor: 'rgba(255, 29, 69, 0.15)',
  },
  heroPlayButton: {
    position: 'absolute',
    alignSelf: 'center',
    top: '44%',
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255, 29, 69, 0.9)',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF1D45',
    shadowOpacity: 0.6,
    shadowRadius: 12,
    elevation: 8,
  },
  playbackActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  trailerActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#1C1C28',
    borderWidth: 1,
    borderColor: '#343448',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  trailerActionText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  fullMovieActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#29151E',
    borderWidth: 1,
    borderColor: 'rgba(255, 29, 69, 0.7)',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  fullMovieOutlineOnly: {
    opacity: 0.65,
  },
  fullMovieActionText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  actionDisabled: {
    opacity: 0.45,
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 20,
    gap: 18,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  titleColumn: {
    flex: 1,
    gap: 4,
  },
  movieTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
  },
  movieSubtitle: {
    color: '#A5A5B5',
    fontSize: 14,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 4,
  },
  ratingValue: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  genrePill: {
    borderWidth: 1,
    borderColor: '#BCBCBC',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  genrePillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 4,
  },
  statBlock: {
    alignItems: 'center',
    gap: 6,
  },
  statValue: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  statLabel: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12,
    fontWeight: '300',
  },
  section: {
    gap: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionHeading: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  priceHint: {
    color: '#FF1D45',
    fontSize: 13,
    fontWeight: '700',
  },
  castRow: {
    gap: 10,
  },
  castCard: {
    width: 80,
    alignItems: 'center',
    gap: 6,
  },
  castAvatar: {
    width: 80,
    height: 80,
    borderRadius: 8,
    backgroundColor: '#1E1E2A',
  },
  castAvatarFallback: {
    width: 80,
    height: 80,
    borderRadius: 8,
    backgroundColor: '#1C1C28',
    borderWidth: 1,
    borderColor: '#2B2B3D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  castInitials: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  castName: {
    color: '#FFFFFF',
    fontSize: 11,
    textAlign: 'center',
  },
  castRole: {
    color: '#8E8EA0',
    fontSize: 10,
    textAlign: 'center',
  },
  synopsisText: {
    color: 'rgba(255, 255, 255, 0.68)',
    fontSize: 13,
    lineHeight: 20,
  },
  showtimesRow: {
    gap: 10,
  },
  showtimeChip: {
    minWidth: 112,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3B3B4F',
    backgroundColor: '#14141C',
    gap: 2,
  },
  showtimeChipActive: {
    backgroundColor: '#FF1D45',
    borderColor: '#FF1D45',
  },
  showtimeDate: {
    color: '#A5A5B5',
    fontSize: 11,
    fontWeight: '500',
  },
  showtimeTime: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  showtimeHall: {
    color: '#8E8EA0',
    fontSize: 11,
  },
  showtimeTextActive: {
    color: '#FFFFFF',
  },
  noShowtimesCard: {
    backgroundColor: '#14141C',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#262636',
  },
  noShowtimesText: {
    color: '#8E8EA0',
    fontSize: 13,
    textAlign: 'center',
  },
  relatedRow: {
    gap: 12,
  },
  relatedCard: {
    width: 118,
    gap: 6,
  },
  relatedPoster: {
    width: 118,
    height: 164,
    borderRadius: 10,
    backgroundColor: '#1C1C26',
  },
  relatedTitle: {
    color: '#D4D4E0',
    fontSize: 12,
    fontWeight: '500',
  },
  stickyFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: 14,
    paddingBottom: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.88)',
  },
  buyTicketsButton: {
    width: '100%',
    maxWidth: 310,
    backgroundColor: '#FF1D45',
    borderRadius: 80,
    paddingVertical: 18,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: '#FF1D45',
    shadowOpacity: 0.55,
    shadowRadius: 12,
    elevation: 8,
  },
  buyTicketsButtonDisabled: {
    backgroundColor: '#2B2B3B',
    shadowOpacity: 0,
  },
  buyTicketsText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
  errorText: {
    color: '#FF5A6E',
    fontSize: 14,
    textAlign: 'center',
  },
  errorActions: {
    flexDirection: 'row',
    gap: 12,
  },
  secondaryPill: {
    borderWidth: 1,
    borderColor: '#3A3A4E',
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  secondaryPillText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  primaryPillSmall: {
    backgroundColor: '#FF1D45',
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  primaryPillSmallText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
