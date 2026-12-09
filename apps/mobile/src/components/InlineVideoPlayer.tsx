import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { VideoView, useVideoPlayer } from 'expo-video';
import { WebView } from 'react-native-webview';

export interface InlineVideoPlayerProps {
  title: string;
  subtitle?: string;
  url: string;
  onClose: () => void;
}

function extractYouTubeId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.includes('youtu.be')) {
      return parsed.pathname.replace('/', '') || null;
    }
    if (parsed.searchParams.has('v')) {
      return parsed.searchParams.get('v');
    }
    const embedMatch = parsed.pathname.match(/\/embed\/([^/?]+)/);
    return embedMatch?.[1] ?? null;
  } catch {
    return null;
  }
}

function buildCleanYouTubePlayerHtml(youtubeId: string): string {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
        <style>
          html, body {
            margin: 0;
            padding: 0;
            width: 100%;
            height: 100%;
            background: #000000;
            overflow: hidden;
          }
          iframe {
            width: 100%;
            height: 100%;
            border: 0;
            display: block;
          }
        </style>
      </head>
      <body>
        <iframe
          src="https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&playsinline=1&controls=1&rel=0&modestbranding=1&fs=1"
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          allowfullscreen
        ></iframe>
      </body>
    </html>
  `;
}

function NativeStreamPlayer({
  title,
  subtitle,
  url,
  onClose,
}: InlineVideoPlayerProps) {
  const videoRef = useRef<VideoView>(null);
  const player = useVideoPlayer(url, (instance) => {
    instance.loop = false;
    instance.play();
  });

  return (
    <View style={styles.playerFrame}>
      <VideoView
        ref={videoRef}
        player={player}
        style={styles.videoView}
        nativeControls
        contentFit="contain"
        fullscreenOptions={{ enable: true }}
      />

      <View style={[styles.controlsBar, styles.controlsBarInline]}>
        <Pressable
          style={styles.controlButton}
          onPress={onClose}
          accessibilityLabel="Close video"
        >
          <Ionicons name="close" size={20} color="#FFFFFF" />
        </Pressable>

        <View style={styles.labelPill}>
          <Text style={styles.labelText} numberOfLines={1}>
            {subtitle || title}
          </Text>
        </View>

        <Pressable
          style={styles.controlButton}
          onPress={() => void videoRef.current?.enterFullscreen()}
          accessibilityLabel="Expand video"
        >
          <Ionicons name="expand-outline" size={20} color="#FFFFFF" />
        </Pressable>
      </View>
    </View>
  );
}

function YouTubeCleanPlayer({
  title,
  subtitle,
  youtubeId,
  onClose,
}: {
  title: string;
  subtitle?: string;
  youtubeId: string;
  onClose: () => void;
}) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const playerHtml = useMemo(
    () => buildCleanYouTubePlayerHtml(youtubeId),
    [youtubeId],
  );

  const renderWebView = (fullscreenMode: boolean) => (
    <View style={styles.playerFrame}>
      <WebView
        source={{ html: playerHtml, baseUrl: 'https://www.youtube-nocookie.com' }}
        style={styles.webview}
        allowsFullscreenVideo
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        javaScriptEnabled
        domStorageEnabled
        setSupportMultipleWindows={false}
        onLoadStart={() => setIsLoading(true)}
        onLoadEnd={() => setIsLoading(false)}
      />

      {isLoading ? (
        <View pointerEvents="none" style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#FF1D45" />
        </View>
      ) : null}

      <View
        style={[
          styles.controlsBar,
          fullscreenMode ? styles.controlsBarFullscreen : styles.controlsBarInline,
        ]}
      >
        <Pressable
          style={styles.controlButton}
          onPress={() => {
            if (fullscreenMode) {
              setIsFullscreen(false);
            } else {
              onClose();
            }
          }}
          accessibilityLabel={fullscreenMode ? 'Exit fullscreen' : 'Stop video'}
        >
          <Ionicons
            name={fullscreenMode ? 'chevron-down' : 'close'}
            size={20}
            color="#FFFFFF"
          />
        </Pressable>

        <View style={styles.labelPill}>
          <Text style={styles.labelText} numberOfLines={1}>
            {subtitle || title}
          </Text>
        </View>

        <Pressable
          style={styles.controlButton}
          onPress={() => setIsFullscreen((prev) => !prev)}
          accessibilityLabel={fullscreenMode ? 'Minimize video' : 'Expand video'}
        >
          <Ionicons
            name={fullscreenMode ? 'contract-outline' : 'expand-outline'}
            size={20}
            color="#FFFFFF"
          />
        </Pressable>
      </View>
    </View>
  );

  return (
    <>
      {!isFullscreen ? (
        renderWebView(false)
      ) : (
        <View style={styles.pausedPlaceholder}>
          <Ionicons name="expand-outline" size={24} color="#A5A5B5" />
          <Text style={styles.pausedText}>Playing in Fullscreen</Text>
        </View>
      )}

      <Modal
        visible={isFullscreen}
        animationType="fade"
        presentationStyle="fullScreen"
        onRequestClose={() => setIsFullscreen(false)}
      >
        <SafeAreaView style={styles.fullscreenRoot}>
          {renderWebView(true)}
        </SafeAreaView>
      </Modal>
    </>
  );
}

export function InlineVideoPlayer({
  title,
  subtitle,
  url,
  onClose,
}: InlineVideoPlayerProps) {
  const youtubeId = useMemo(() => extractYouTubeId(url), [url]);

  if (youtubeId) {
    return (
      <YouTubeCleanPlayer
        title={title}
        subtitle={subtitle}
        youtubeId={youtubeId}
        onClose={onClose}
      />
    );
  }

  return (
    <NativeStreamPlayer
      title={title}
      subtitle={subtitle}
      url={url}
      onClose={onClose}
    />
  );
}

const styles = StyleSheet.create({
  playerFrame: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#000000',
    position: 'relative',
  },
  videoView: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#000000',
  },
  webview: {
    flex: 1,
    width: '100%',
    backgroundColor: '#000000',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  controlsBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  controlsBarInline: {
    top: 44,
  },
  controlsBarFullscreen: {
    top: 14,
  },
  controlButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(13, 13, 18, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelPill: {
    maxWidth: '62%',
    backgroundColor: 'rgba(13, 13, 18, 0.72)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  labelText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  pausedPlaceholder: {
    flex: 1,
    backgroundColor: '#0D0D12',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  pausedText: {
    color: '#A5A5B5',
    fontSize: 13,
    fontWeight: '600',
  },
  fullscreenRoot: {
    flex: 1,
    backgroundColor: '#000000',
  },
});
