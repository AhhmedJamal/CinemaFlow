import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { apiClient } from '../../src/api/client';

export default function StaffScannerScreen() {
  const [checkinCode, setCheckinCode] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [resultMessage, setResultMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  async function handleVerify(): Promise<void> {
    if (!checkinCode.trim()) {
      setResultMessage({ ok: false, text: 'أدخل رمز التذكرة أولاً.' });
      return;
    }

    setIsSubmitting(true);
    setResultMessage(null);

    try {
      await apiClient.post('/check-in', {
        checkin_code: checkinCode.trim().toUpperCase(),
      });
      setResultMessage({
        ok: true,
        text: `تم تسجيل حضور التذكرة ${checkinCode.trim().toUpperCase()} بنجاح.`,
      });
      setCheckinCode('');
    } catch (error: any) {
      setResultMessage({
        ok: false,
        text:
          error?.response?.data?.message ??
          'تعذر التحقق من التذكرة أو الرمز غير صالح.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </Pressable>
        <Text style={styles.headerTitle}>Staff Check-In</Text>
        <View style={styles.spacer} />
      </View>

      <View style={styles.card}>
        <Ionicons name="qr-code" size={48} color="#FF1D45" />
        <Text style={styles.cardTitle}>تأكيد دخول التذكرة</Text>
        <Text style={styles.cardSubtitle}>
          أدخل رمز Check-In المكون من 12 حرفاً الظاهر على تذكرة العميل
        </Text>

        <TextInput
          style={styles.input}
          placeholder="مثال: ABC123DEF456"
          placeholderTextColor="#6E6E80"
          autoCapitalize="characters"
          value={checkinCode}
          onChangeText={setCheckinCode}
        />

        {resultMessage ? (
          <View
            style={[
              styles.feedbackBox,
              resultMessage.ok ? styles.feedbackOk : styles.feedbackErr,
            ]}
          >
            <Text style={styles.feedbackText}>{resultMessage.text}</Text>
          </View>
        ) : null}

        <Pressable
          style={[styles.verifyButton, isSubmitting && styles.buttonDisabled]}
          disabled={isSubmitting}
          onPress={() => void handleVerify()}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.verifyText}>تحقق وسجّل الحضور</Text>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0D0D12',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#14141C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spacer: {
    width: 40,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  card: {
    margin: 20,
    marginTop: 40,
    backgroundColor: '#14141C',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: '#232332',
    alignItems: 'center',
    gap: 14,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
  },
  cardSubtitle: {
    color: '#A5A5B5',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  input: {
    width: '100%',
    backgroundColor: '#1E1E2A',
    color: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 2,
    textAlign: 'center',
    borderWidth: 1,
    borderColor: '#2A2A3B',
  },
  feedbackBox: {
    width: '100%',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
  },
  feedbackOk: {
    backgroundColor: 'rgba(34, 197, 94, 0.14)',
    borderColor: 'rgba(34, 197, 94, 0.45)',
  },
  feedbackErr: {
    backgroundColor: 'rgba(255, 29, 69, 0.14)',
    borderColor: 'rgba(255, 29, 69, 0.45)',
  },
  feedbackText: {
    color: '#FFFFFF',
    fontSize: 13,
    textAlign: 'center',
  },
  verifyButton: {
    width: '100%',
    backgroundColor: '#FF1D45',
    borderRadius: 999,
    paddingVertical: 15,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  verifyText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
