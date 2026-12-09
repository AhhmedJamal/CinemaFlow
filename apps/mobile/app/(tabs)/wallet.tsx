import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { apiClient } from '../../src/api/client';
import { CreditTransaction, WalletResponse } from '../../src/types/cinema';

const TOP_UP_PRESETS = ['100', '250', '500'];

function getTransactionMeta(type: CreditTransaction['type']) {
  switch (type) {
    case 'deposit':
      return { label: 'شحن رصيد', color: '#4ADE80', sign: '+' };
    case 'cancellation_refund':
      return { label: 'استرداد إلغاء', color: '#38BDF8', sign: '+' };
    case 'booking_debit':
      return { label: 'خصم حجز تذاكر', color: '#FF5A6E', sign: '-' };
    default:
      return { label: 'تعديل رصيد', color: '#FACC15', sign: '' };
  }
}

export default function WalletScreen() {
  const [balance, setBalance] = useState<string>('0.00');
  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isToppingUp, setIsToppingUp] = useState<boolean>(false);

  const loadWallet = useCallback(async (refresh = false): Promise<void> => {
    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    try {
      const response = await apiClient.get<WalletResponse>('/wallet');
      setBalance(response.data.credit_balance ?? '0.00');
      setTransactions(response.data.transactions?.data ?? []);
    } catch (error: any) {
      Alert.alert(
        'خطأ',
        error?.response?.data?.message ?? 'تعذر تحميل بيانات المحفظة.',
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadWallet(false);
    }, [loadWallet]),
  );

  async function handleTopUp(amountString: string): Promise<void> {
    const numeric = Number(amountString);
    if (!Number.isFinite(numeric) || numeric < 1) {
      Alert.alert('تنبيه', 'أدخل مبلغاً صحيحاً للشحن.');
      return;
    }

    setIsToppingUp(true);
    try {
      const response = await apiClient.post<{ credit_balance: string }>(
        '/wallet/top-up',
        {
          amount: numeric,
          description: `Mobile Top-Up (${numeric} Cr)`,
        },
      );
      setBalance(response.data.credit_balance);
      setCustomAmount('');
      await loadWallet(false);
    } catch (error: any) {
      Alert.alert(
        'تعذر الشحن',
        error?.response?.data?.message ?? 'حدث خطأ أثناء شحن الرصيد.',
      );
    } finally {
      setIsToppingUp(false);
    }
  }

  function renderTransaction({ item }: { item: CreditTransaction }) {
    const meta = getTransactionMeta(item.type);
    const dateLabel = new Date(item.created_at).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

    return (
      <View style={styles.txRow}>
        <View style={styles.txLeft}>
          <Text style={styles.txTitle}>{meta.label}</Text>
          <Text style={styles.txSubtitle} numberOfLines={1}>
            {item.description || dateLabel}
          </Text>
        </View>
        <View style={styles.txRight}>
          <Text style={[styles.txAmount, { color: meta.color }]}>
            {meta.sign}
            {Math.abs(Number(item.amount)).toFixed(2)} Cr
          </Text>
          <Text style={styles.txBalanceAfter}>
            Bal: {item.balance_after} Cr
          </Text>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.screenTitle}>Wallet & Credits</Text>

      <View style={styles.balanceCard}>
        <View style={styles.balanceTop}>
          <Text style={styles.balanceLabel}>AVAILABLE CREDITS</Text>
          <Ionicons name="sparkles" size={18} color="#FF1D45" />
        </View>
        <Text style={styles.balanceValue}>{balance} Cr</Text>

        <View style={styles.presetsRow}>
          {TOP_UP_PRESETS.map((preset) => (
            <Pressable
              key={preset}
              style={styles.presetChip}
              disabled={isToppingUp}
              onPress={() => void handleTopUp(preset)}
            >
              <Text style={styles.presetText}>+{preset} Cr</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.customRow}>
          <TextInput
            style={styles.amountInput}
            placeholder="مبلغ مخصص..."
            placeholderTextColor="#6E6E80"
            keyboardType="numeric"
            value={customAmount}
            onChangeText={setCustomAmount}
          />
          <Pressable
            style={[styles.topUpButton, isToppingUp && styles.buttonDisabled]}
            disabled={isToppingUp}
            onPress={() => void handleTopUp(customAmount)}
          >
            {isToppingUp ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.topUpButtonText}>شحن الرصيد</Text>
            )}
          </Pressable>
        </View>
      </View>

      <Text style={styles.ledgerHeading}>Transaction Ledger</Text>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#FF1D45" />
        </View>
      ) : (
        <FlatList
          data={transactions}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderTransaction}
          contentContainerStyle={styles.ledgerList}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void loadWallet(true)}
              tintColor="#FF1D45"
            />
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>لا توجد حركات رصيد حتى الآن.</Text>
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
  screenTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    paddingHorizontal: 20,
    marginBottom: 14,
  },
  balanceCard: {
    marginHorizontal: 20,
    backgroundColor: '#14141C',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#262636',
    gap: 14,
  },
  balanceTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceLabel: {
    color: '#8E8EA0',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  balanceValue: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '800',
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  presetChip: {
    flex: 1,
    backgroundColor: '#1E1E2A',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2C2C3E',
  },
  presetText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  customRow: {
    flexDirection: 'row',
    gap: 10,
  },
  amountInput: {
    flex: 1,
    backgroundColor: '#1E1E2A',
    color: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#2C2C3E',
  },
  topUpButton: {
    backgroundColor: '#FF1D45',
    borderRadius: 12,
    paddingHorizontal: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  topUpButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  ledgerHeading: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    paddingHorizontal: 20,
    marginTop: 20,
    marginBottom: 10,
  },
  ledgerList: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 10,
  },
  txRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#14141C',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#232332',
  },
  txLeft: {
    flex: 1,
    gap: 3,
    paddingRight: 12,
  },
  txTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  txSubtitle: {
    color: '#8E8EA0',
    fontSize: 12,
  },
  txRight: {
    alignItems: 'flex-end',
    gap: 3,
  },
  txAmount: {
    fontSize: 14,
    fontWeight: '700',
  },
  txBalanceAfter: {
    color: '#6E6E80',
    fontSize: 11,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: '#8E8EA0',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 32,
  },
});
