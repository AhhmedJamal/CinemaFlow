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
import { router } from 'expo-router';
import { apiClient } from '../../src/api/client';
import { setAuthToken } from '../../src/storage/tokenStorage';
import { User } from '../../src/types/cinema';

interface LoginResponse {
  token: string;
  token_type: string;
  user: User;
}

export default function LoginScreen() {
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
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
      <View style={styles.card}>
        <Text style={styles.title}>CinemaFlow</Text>
        <Text style={styles.subtitle}>سجل دخولك لحجز المقاعد وإدارة رصيدك</Text>

        {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}

        <TextInput
          style={styles.input}
          placeholder="البريد الإلكتروني"
          placeholderTextColor="#888"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />

        <TextInput
          style={styles.input}
          placeholder="كلمة المرور"
          placeholderTextColor="#888"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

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
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0E0E12',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#191922',
    borderRadius: 16,
    padding: 24,
    gap: 14,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    color: '#A5A5B5',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 6,
  },
  errorText: {
    color: '#FF5A6E',
    fontSize: 13,
    textAlign: 'center',
  },
  input: {
    backgroundColor: '#242430',
    color: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  button: {
    backgroundColor: '#E50914',
    borderRadius: 12,
    paddingVertical: 14,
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
});