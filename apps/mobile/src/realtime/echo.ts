import Echo from 'laravel-echo';
import Pusher from 'pusher-js/react-native';

export interface EchoConfig {
  token: string;
  apiBaseUrl?: string;
  reverbHost?: string;
  reverbPort?: number;
  reverbKey?: string;
  useTLS?: boolean;
}

export function createEchoClient(config: EchoConfig): Echo<'reverb'> {
  const apiBaseUrl = config.apiBaseUrl ?? process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000';
  const reverbHost = config.reverbHost ?? process.env.EXPO_PUBLIC_REVERB_HOST ?? 'localhost';
  const reverbPort = config.reverbPort ?? Number(process.env.EXPO_PUBLIC_REVERB_PORT ?? 8080);
  const reverbKey = config.reverbKey ?? process.env.EXPO_PUBLIC_REVERB_APP_KEY ?? '';
  const useTLS = config.useTLS ?? process.env.EXPO_PUBLIC_REVERB_SCHEME === 'https';

  return new Echo({
    broadcaster: 'reverb',
    Pusher,
    key: reverbKey,
    wsHost: reverbHost,
    wsPort: reverbPort,
    wssPort: reverbPort,
    forceTLS: useTLS,
    enabledTransports: ['ws', 'wss'],
    authEndpoint: `${apiBaseUrl.replace(/\/api\/v1\/?$/, '')}/broadcasting/auth`,
    auth: {
      headers: {
        Authorization: `Bearer ${config.token}`,
        Accept: 'application/json',
      },
    },
  });
}
