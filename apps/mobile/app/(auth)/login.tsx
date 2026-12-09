import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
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

interface LoginResponse {
  token: string;
  token_type: string;
  user: User;
}

export default function LoginScreen() {
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleLogin(): Promise<void> {
    setErrorMessage(null);

    if (!email.trim() || !password) {
      setErrorMessage('من فضلك أدخل البريد الإلكتروني وكلمة المرور.');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await apiClient.post<LoginResponse>('/auth/login', {
        email: email.trim(),
        password,
        device_name: `${Platform.OS}-device`,
      });

      await setAuthToken(response.data.token);
      await setStoredUser(response.data.user);
      router.replace('/(tabs)/home');
    } catch (error: any) {
      const backendMessage =
        error?.response?.data?.message ||
        error?.response?.data?.errors?.email?.[0] ||
        'تعذر تسجيل الدخول، تأكد من البيانات والاتصال.';
      setErrorMessage(backendMessage);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.brandLockup}>
        <View style={styles.brandBadge}>
          <Ionicons name="film" size={26} color="#FF1D45" />
        </View>
        <Text style={styles.title}>CinemaFlow</Text>
        <Text style={styles.subtitle}>سجل دخولك لحجز المقاعد وإدارة رصيدك</Text>
      </View>

      <View style={styles.card}>
        {errorMessage ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        ) : null}

        <TextInput
          style={styles.input}
          placeholder="البريد الإلكتروني"
          placeholderTextColor="#6E6E80"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />

        <View style={styles.passwordWrap}>
          <TextInput
            style={styles.passwordInput}
            placeholder="كلمة المرور"
            placeholderTextColor="#6E6E80"
            secureTextEntry={!showPassword}
            value={password}
            onChangeText={setPassword}
          />
          <Pressable
            style={styles.eyeButton}
            onPress={() => setShowPassword((prev) => !prev)}
          >
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color="#A5A5B5"
            />
          </Pressable>
        </View>

        <Pressable
          style={[styles.button, isSubmitting && styles.buttonDisabled]}
          onPress={handleLogin}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>تسجيل الدخول</Text>
          )}
        </Pressable>

        <View style={styles.footerRow}>
          <Text style={styles.footerText}>ليس لديك حساب؟</Text>
          <Link href="/(auth)/register" asChild>
            <Pressable>
              <Text style={styles.footerLink}>إنشاء حساب جديد</Text>
            </Pressable>
          </Link>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D0D12',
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
    marginBottom: 4,
  },
  card: {
    backgroundColor: '#14141C',
    borderRadius: 24,
    padding: 24,
    gap: 14,
    borderWidth: 1,
    borderColor: '#232332',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
  },
  subtitle: {
    color: '#A5A5B5',
    fontSize: 14,
    textAlign: 'center',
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
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1E2A',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2A2A3B',
  },
  passwordInput: {
    flex: 1,
    color: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
  },
  eyeButton: {
    paddingHorizontal: 14,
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
