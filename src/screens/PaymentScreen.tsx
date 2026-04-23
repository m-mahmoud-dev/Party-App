import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect } from 'react';
import { AppButton } from '../components/AppButton';
import { AppHeader } from '../components/AppHeader';
import { StatusBadge } from '../components/StatusBadge';
import { colors } from '../theme/colors';
import { shadows } from '../theme/shadows';
import { typography } from '../theme/typography';
import { RootStackParamList } from '../types/screens';
import { apiClient } from '../api/client';
import { useLocale } from '../context/LocaleContext';

type Props = NativeStackScreenProps<RootStackParamList, 'Payments'>;

interface Payment {
  id: number;
  date_paiement: string;
  montant: number;
  statut: string;
  type: string;
}

export function PaymentScreen({ navigation }: Props) {
  const { t } = useLocale();
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [history, setHistory] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPayments = async () => {
    try {
      const data = await apiClient<Payment[]>('/payments');
      setHistory(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  const currentYear = new Date().getFullYear();
  const hasPaidThisYear = history.some((payment) => {
    const paymentYear = new Date(payment.date_paiement).getFullYear();
    return paymentYear === currentYear && payment.statut === 'VALIDE';
  });
  const dueAmount = hasPaidThisYear ? 0 : 50;

  const processPayment = async (methodName: string) => {
    setShowPaymentModal(false);
    try {
      await apiClient('/payments', {
        method: 'POST',
        data: { montant: dueAmount || 50, type: 'COTISATION_ANNUELLE' }
      });
      Alert.alert(
        t('payments.paymentSuccess'),
        t('payments.paymentSuccessMessage', { method: methodName }),
        [{ text: t('common.ok') }]
      );
      fetchPayments(); // Refresh list
    } catch (err: any) {
      Alert.alert(t('payments.paymentFailed'), err.message || t('payments.paymentFailedMessage'));
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.safeArea, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.deepBlue} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <AppHeader title={t('payments.title')} onBack={() => navigation.navigate('Home')} bottomPadding={96} />

          <View style={styles.contentWrap}>
            <View style={styles.card}>
              <View style={styles.topRow}>
                <View>
                  <Text style={styles.periodLabel}>{t('payments.currentAmountDue')}</Text>
                  <Text style={styles.amount}>${dueAmount.toFixed(2)}</Text>
                </View>
                <View style={styles.amountIconWrap}>
                  <Feather name="credit-card" size={28} color={colors.successGreen} />
                </View>
              </View>

              <AppButton
                label={dueAmount === 0 ? t('payments.paidThisYear') : t('payments.payNow')}
                variant="secondary"
                style={styles.payNowButton}
                onPress={() => setShowPaymentModal(true)}
                disabled={dueAmount === 0}
              />
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>{t('payments.paymentHistory')}</Text>
              <View style={styles.historyList}>
                {history.length > 0 ? (
                  history.map((payment) => (
                    <View key={payment.id} style={styles.historyRow}>
                      <View>
                        <Text style={styles.historyType}>{payment.type}</Text>
                        <Text style={styles.historyDate}>{new Date(payment.date_paiement).toLocaleDateString()}</Text>
                      </View>
                      <View style={styles.historyRight}>
                        <Text style={styles.historyAmount}>${Number(payment.montant).toFixed(2)}</Text>
                        <StatusBadge
                          label={payment.statut}
                          outlined
                          borderColor={colors.successGreen}
                          textColor={colors.successGreen}
                        />
                      </View>
                    </View>
                  ))
                ) : (
                  <Text style={styles.sectionTitle}>{t('payments.noPayments')}</Text>
                )}
              </View>
            </View>
          </View>
        </ScrollView>

        <Modal visible={showPaymentModal} transparent animationType="fade" onRequestClose={() => setShowPaymentModal(false)}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>{t('payments.selectMethod')}</Text>
              <Text style={styles.modalDescription}>{t('payments.chooseMethod')}</Text>

              <View style={styles.modalOptions}>
                {[
                  { id: 'card', label: t('payments.creditCard'), sub: t('payments.creditCardSub'), icon: 'credit-card' as const },
                  { id: 'wallet', label: t('payments.wallet'), sub: t('payments.walletSub'), icon: 'briefcase' as const },
                  { id: 'bank', label: t('payments.bank'), sub: t('payments.bankSub'), icon: 'home' as const },
                ].map((method) => (
                  <Pressable
                    key={method.id}
                    style={styles.optionRow}
                    onPress={() => processPayment(method.label)}
                  >
                    <View style={styles.optionIconWrap}>
                      <Feather name={method.icon} size={24} color={colors.deepBlue} />
                    </View>
                    <View>
                      <Text style={styles.optionTitle}>{method.label}</Text>
                      <Text style={styles.optionSub}>{method.sub}</Text>
                    </View>
                  </Pressable>
                ))}
              </View>

              <AppButton label={t('common.close')} variant="outline" onPress={() => setShowPaymentModal(false)} style={styles.closeButton} />
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.lightGray,
  },
  container: {
    flex: 1,
    backgroundColor: colors.lightGray,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  contentWrap: {
    paddingHorizontal: 24,
    marginTop: -64,
    gap: 24,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 24,
    ...shadows.card,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  periodLabel: {
    ...typography.bodySm,
    color: colors.secondaryText,
    marginBottom: 4,
  },
  amount: {
    ...typography.h1,
    color: colors.primaryText,
    fontWeight: '400',
  },
  amountIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#2E7D3215',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dueRow: {
    borderTopWidth: 1,
    borderTopColor: colors.mediumGray,
    paddingTop: 16,
    marginBottom: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dueLabel: {
    ...typography.bodyXs,
    color: colors.secondaryText,
  },
  dueValue: {
    ...typography.bodySm,
    color: colors.primaryText,
  },
  payNowButton: {
    width: '100%',
  },
  sectionTitle: {
    ...typography.body,
    color: colors.primaryText,
    fontWeight: '500',
    marginBottom: 16,
  },
  historyList: {
    gap: 12,
  },
  historyRow: {
    backgroundColor: colors.lightGray,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyType: {
    ...typography.bodySm,
    color: colors.primaryText,
    marginBottom: 4,
  },
  historyDate: {
    ...typography.bodyXs,
    color: colors.secondaryText,
  },
  historyRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  historyAmount: {
    ...typography.bodySm,
    color: colors.primaryText,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 20,
    ...shadows.lg,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.primaryText,
    marginBottom: 4,
  },
  modalDescription: {
    ...typography.bodySm,
    color: colors.secondaryText,
    marginBottom: 16,
  },
  modalOptions: {
    gap: 12,
  },
  optionRow: {
    backgroundColor: colors.lightGray,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  optionIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTitle: {
    ...typography.bodySm,
    color: colors.primaryText,
    marginBottom: 2,
  },
  optionSub: {
    ...typography.bodyXs,
    color: colors.secondaryText,
  },
  closeButton: {
    marginTop: 16,
  },
});

