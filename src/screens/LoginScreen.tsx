import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';
import { Alert, KeyboardAvoidingView, Linking, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { AppButton } from '../components/AppButton';
import { AppInput } from '../components/AppInput';
import { SUPPORT_EMAIL, SUPPORT_PHONE } from '../api/client';
import { useLocale } from '../context/LocaleContext';
import { colors } from '../theme/colors';
import { shadows } from '../theme/shadows';
import { typography } from '../theme/typography';
import { RootStackParamList } from '../types/screens';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

import { useAuth } from '../context/AuthContext';
import { apiClient } from '../api/client';

export function LoginScreen({ navigation }: Props) {
  const [membershipId, setMembershipId] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const { t } = useLocale();

  const handleLogin = async () => {
    if (!membershipId.trim() || !accessCode.trim()) {
      setError(t('login.missingCredentials'));
      return;
    }
    setError('');
    setIsLoading(true);
    
    try {
      const response = await apiClient<{ token: string, user: any }>('/auth/login', {
        data: { identifier: membershipId, password: accessCode },
        requireAuth: false
      });
      
      await login(response.token, response.user);
    } catch (err: any) {
      setError(err.message || t('login.loginFailed'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.container}>
          <View style={styles.header}>
            <View style={styles.headerCenter}>
              <View style={styles.logoWrap}>
                <Text style={styles.logoEmoji}></Text>
              </View>
              <Text style={styles.headerTitle}>{t('splash.title')}</Text>
              <Text style={styles.headerSubtitle}>{t('login.subtitle')}</Text>
            </View>
          </View>

          <View style={styles.content}>
            <View style={styles.card}>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>{t('login.membershipNumber')}</Text>
                <AppInput
                  placeholder={t('login.membershipPlaceholder')}
                  value={membershipId}
                  onChangeText={(text) => {
                    setMembershipId(text);
                    if (error) setError('');
                  }}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>{t('login.accessCode')}</Text>
                <AppInput
                  placeholder={t('login.accessCodePlaceholder')}
                  secureTextEntry
                  value={accessCode}
                  onChangeText={(text) => {
                    setAccessCode(text);
                    if (error) setError('');
                  }}
                />
              </View>

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              <AppButton
                label={isLoading ? t('login.signingIn') : t('login.loginButton')}
                onPress={handleLogin}
                style={styles.loginButton}
                disabled={isLoading}
              />

              <View style={styles.cardFooter}>
                <Text
                  style={styles.requestCode}
                  onPress={async () => {
                    const supportSubject = encodeURIComponent(t('login.requestSubject'));
                    const supportBody = encodeURIComponent(t('login.requestBody'));

                    try {
                      await Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${supportSubject}&body=${supportBody}`);
                    } catch {
                      try {
                        await Linking.openURL(`tel:${SUPPORT_PHONE.replace(/\s/g, '')}`);
                      } catch {
                        Alert.alert(
                          t('login.supportUnavailable'),
                          t('login.supportFallback', { phone: SUPPORT_PHONE, email: SUPPORT_EMAIL }),
                          [{ text: t('common.ok') }],
                        );
                      }
                    }
                  }}
                >
                  {t('login.requestAccessCode')}
                </Text>
                <View style={styles.supportRow}>
                  <Feather name="phone" size={16} color={colors.secondaryText} />
                  <Text style={styles.supportText}>{t('login.support')}: {SUPPORT_PHONE}</Text>
                </View>
              </View>
            </View>

            <View style={styles.securityRow}>
              <Feather name="shield" size={16} color={colors.secondaryText} />
              <Text style={styles.securityText}>{t('login.secureAuthentication')}</Text>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.lightGray,
  },
  keyboardAvoid: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: colors.lightGray,
  },
  header: {
    backgroundColor: colors.deepBlue,
    paddingTop: 12,
    paddingBottom: 128,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerCenter: {
    alignItems: 'center',
  },
  logoWrap: {
    width: 64,
    height: 64,
    backgroundColor: colors.white,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  logoEmoji: {
    fontSize: 30,
    lineHeight: 30,
  },
  headerTitle: {
    ...typography.h2,
    fontWeight: '400',
    color: colors.white,
    marginBottom: 4,
  },
  headerSubtitle: {
    ...typography.bodySm,
    color: colors.mediumGray,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    marginTop: -80,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 24,
    ...shadows.card,
  },
  fieldGroup: {
    marginBottom: 24,
  },
  label: {
    ...typography.body,
    fontWeight: '500',
    color: colors.primaryText,
    marginBottom: 8,
  },
  errorText: {
    ...typography.bodySm,
    color: colors.errorRed,
    marginBottom: 16,
    textAlign: 'center',
  },
  loginButton: {
    width: '100%',
    marginTop: 0,
  },
  cardFooter: {
    marginTop: 24,
    gap: 12,
  },
  requestCode: {
    ...typography.bodySm,
    color: colors.royalBlue,
    textAlign: 'center',
  },
  supportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  supportText: {
    ...typography.bodySm,
    color: colors.secondaryText,
  },
  securityRow: {
    marginTop: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  securityText: {
    ...typography.bodySm,
    color: colors.secondaryText,
  },
});
