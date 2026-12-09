import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import { apiClient } from '../../src/api/client';
import { setAuthToken, setStoredUser } from '../../src/storage/tokenStorage';
import { User } from '../../src/types/cinema';

interface RegisterResponse {
  token: string;
  token_type: string;
  user: User;
}

export default function RegisterScreen() {
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [passwordConfirmation, setPasswordConfirmation] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleRegister(): Promise<void> {
    setErrorMessage(null);

    if (!name.trim() || !email.trim() || !password || !passwordConfirmation) {
      setErrorMessage('من فضلك أكمل جميع الحقول المطلوبة.');
      return;
    }

    if (password.length < 8) {
      setErrorMessage('يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.');
      return;
    }

    if (password !== passwordConfirmation) {
      setErrorMessage('كلمة المرور وتأكيدها غير متطابقين.');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await apiClient.post<RegisterResponse>('/auth/register', {
        name: name.trim(),
        email: email.trim(),
        password,
        password_confirmation: passwordConfirmation,
        device_name: `${Platform.OS}-device`,
      });

      await setAuthToken(response.data.token);
      await setStoredUser(response.data.user);
      router.replace('/(tabs)/home');
    } catch (error: any) {
      const errors = error?.response?.data?.errors;
      const firstValidationError = errors
        ? Object.values<string[]>(errors)[0]?.[0]
        : null;
      setErrorMessage(
        firstValidationError ||
          error?.response?.data?.message ||
          'تعذر إنشاء الحساب، تأكد من البيانات.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandLockup}>
          <View style={styles.brandBadge}>
            <Ionicons name="film" size={26} color="#FF1D45" />
          </View>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>انضم إلى CinemaFlow لحجز تذاكرك بسهولة</Text>
        </View>

        <View style={styles.card}>
          {errorMessage ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          <TextInput
            style={styles.input}
            placeholder="الاسم الكامل"
            placeholderTextColor="#6E6E80"
            value={name}
            onChangeText={setName}
          />

          <TextInput
            style={styles.input}
            placeholder="البريد الإلكتروني"
            placeholderTextColor="#6E6E80"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />

          <TextInput
            style={styles.input}
            placeholder="كلمة المرور (8 أحرف على الأقل)"
            placeholderTextColor="#6E6E80"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <TextInput
            style={styles.input}
            placeholder="تأكيد كلمة المرور"
            placeholderTextColor="#6E6E80"
            secureTextEntry
            value={passwordConfirmation}
            onChangeText={setPasswordConfirmation}
          />

          <Pressable
            style={[styles.button, isSubmitting && styles.buttonDisabled]}
            onPress={handleRegister}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>إنشاء الحساب</Text>
            )}
          </Pressable>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>لديك حساب بالفعل؟</Text>
            <Link href="/(auth)/login" asChild>
              <Pressable>
                <Text style={styles.footerLink}>تسجيل الدخول</Text>
              </Pressable>
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D0D12',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
    gap: 24,
  },
  brandLockup: {
    alignItems: 'center',
    gap: 8,
  },
  brandBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 29, 69, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 29, 69, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '800',
  },
  subtitle: {
    color: '#A5A5B5',
    fontSize: 14,
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#14141C',
    borderRadius: 24,
    padding: 24,
    gap: 14,
    borderWidth: 1,
    borderColor: '#232332',
  },
  errorBox: {
    backgroundColor: 'rgba(255, 29, 69, 0.12)',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 29, 69, 0.35)',
  },
  errorText: {
    color: '#FF6B85',
    fontSize: 13,
    textAlign: 'center',
  },
  input: {
    backgroundColor: '#1E1E2A',
    color: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#2A2A3B',
  },
  button: {
    backgroundColor: '#FF1D45',
    borderRadius: 80,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 6,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  footerText: {
    color: '#A5A5B5',
    fontSize: 13,
  },
  footerLink: {
    color: '#FF1D45',
    fontSize: 13,
    fontWeight: '700',
  },
});
