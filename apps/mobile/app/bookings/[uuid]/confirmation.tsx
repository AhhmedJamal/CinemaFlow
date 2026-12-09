import React, { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import {
  BookingConfirmationMotion,
  BookingConfirmationState,
} from '../../../src/components/BookingConfirmationMotion';

export default function BookingConfirmationScreen() {
  const { uuid } = useLocalSearchParams<{ uuid: string }>();
  const [status, setStatus] = useState<BookingConfirmationState>('loading');

  // Matches Figma prototype frame `6:18894` (AFTER_TIMEOUT: 2000ms -> confirmed)
  useEffect(() => {
    const timer = setTimeout(() => {
      setStatus('confirmed');
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  function handleAnimationComplete(): void {
    if (uuid) {
      router.replace({
        pathname: '/bookings/[uuid]/ticket',
        params: { uuid },
      });
      return;
    }

    router.replace('/(tabs)/bookings');
  }

  return (
    <BookingConfirmationMotion
      status={status}
      onComplete={handleAnimationComplete}
      onRetry={() => setStatus('loading')}
    />
  );
}
