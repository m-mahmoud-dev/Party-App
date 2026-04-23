import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useEffect, useState } from 'react';
import { AppButton } from '../components/AppButton';
import { AppHeader } from '../components/AppHeader';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useLocale } from '../context/LocaleContext';
import { colors } from '../theme/colors';
import { shadows } from '../theme/shadows';
import { typography } from '../theme/typography';
import { RootStackParamList } from '../types/screens';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

interface SettingsData {
  pushEnabled: boolean;
  emailEnabled: boolean;
  twoFactorEnabled: boolean;
  language: string;
  supportPhone: string;
  supportEmail: string;
}

export function SettingsScreen({ navigation }: Props) {
  const { logout } = useAuth();
  const { language: currentLanguage, setLanguage: setAppLanguage, t } = useLocale();
  const [pushEnabled, setPushEnabled] = useState(true);
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [language, setLanguage] = useState<'fr' | 'en'>('fr');
  const [supportPhone, setSupportPhone] = useState('+222 26 74 00 01');
  const [supportEmail, setSupportEmail] = useState('support@party.org');
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const data = await apiClient<SettingsData>('/settings');
        setPushEnabled(data.pushEnabled);
        setEmailEnabled(data.emailEnabled);
        setTwoFactorEnabled(data.twoFactorEnabled);
        setLanguage(data.language === 'en' ? 'en' : 'fr');
        setSupportPhone(data.supportPhone);
        setSupportEmail(data.supportEmail);
      } catch (error) {
        console.error(error);
      }
    };

    fetchSettings();
  }, []);

  useEffect(() => {
    setLanguage(currentLanguage);
  }, [currentLanguage]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiClient('/settings', {
        method: 'PUT',
        data: {
          pushEnabled,
          emailEnabled,
          twoFactorEnabled,
          language,
        },
      });
      await setAppLanguage(language);
      Alert.alert(t('settings.settingsSaved'), t('settings.settingsSavedMessage'));
    } catch (error: any) {
      Alert.alert(t('common.error'), error.message || t('settings.couldNotSave'));
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(t('settings.logoutTitle'), t('settings.logoutMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.logout'),
        style: 'destructive',
        onPress: async () => {
          setLoggingOut(true);
          try {
            await logout();
          } finally {
            setLoggingOut(false);
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <AppHeader title={t('settings.title')} onBack={() => navigation.navigate('Home')} />

          <View style={styles.contentWrap}>
            <View style={styles.settingsCard}>
              <View style={styles.groupHeader}>
                <Text style={styles.groupHeaderText}>{t('settings.notifications')}</Text>
              </View>

              <View style={styles.itemList}>
                <SettingToggleItem
                  icon="bell"
                  label={t('settings.pushNotifications')}
                  description={t('settings.pushDescription')}
                  value={pushEnabled}
                  onChange={setPushEnabled}
                />
                <SettingToggleItem
                  icon="mail"
                  label={t('settings.emailNotifications')}
                  description={t('settings.emailDescription')}
                  value={emailEnabled}
                  onChange={setEmailEnabled}
                />
              </View>
            </View>

            <View style={styles.settingsCard}>
              <View style={styles.groupHeader}>
                <Text style={styles.groupHeaderText}>{t('settings.privacy')}</Text>
              </View>

              <View style={styles.itemList}>
                <SettingToggleItem
                  icon="shield"
                  label={t('settings.twoFactor')}
                  description={t('settings.twoFactorDescription')}
                  value={twoFactorEnabled}
                  onChange={setTwoFactorEnabled}
                />
                <SettingLinkItem
                  icon="globe"
                  label={t('settings.language')}
                  description={language === 'fr' ? t('common.french') : t('common.english')}
                  onPress={() => setLanguage((current) => (current === 'fr' ? 'en' : 'fr'))}
                />
                <SettingLinkItem
                  icon="help-circle"
                  label={t('settings.helpSupport')}
                  description={`${t('common.contact')} ${supportEmail}`}
                  onPress={async () => {
                    try {
                      await Linking.openURL(`mailto:${supportEmail}?subject=${encodeURIComponent('Party Platform Support')}`);
                    } catch {
                      try {
                        await Linking.openURL(`tel:${supportPhone.replace(/\s/g, '')}`);
                      } catch {
                        Alert.alert(
                          t('settings.helpSupport'),
                          t('settings.helpSupportMessage', { email: supportEmail, phone: supportPhone }),
                          [{ text: t('common.ok') }],
                        );
                      }
                    }
                  }}
                />
              </View>
            </View>

            <AppButton label={saving ? t('common.saving') : t('settings.savePreferences')} style={styles.saveBtn} onPress={handleSave} disabled={saving} />
            <AppButton
              label={loggingOut ? t('common.loggingOut') : t('common.logout')}
              variant="outline"
              textColor={colors.errorRed}
              style={styles.logoutBtn}
              onPress={handleLogout}
              disabled={loggingOut}
            />

            <View style={styles.versionWrap}>
              <Text style={styles.versionText}>{t('settings.versionName')}</Text>
              <Text style={styles.versionText}>{t('settings.versionLabel')}</Text>
            </View>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

type ToggleItemProps = {
  icon: React.ComponentProps<typeof Feather>['name'];
  label: string;
  description: string;
  value: boolean;
  onChange: (value: boolean) => void;
};

function SettingToggleItem({ icon, label, description, value, onChange }: ToggleItemProps) {
  return (
    <View style={styles.settingItem}>
      <View style={styles.itemLeft}>
        <View style={styles.iconWrap}>
          <Feather name={icon} size={20} color={colors.deepBlue} />
        </View>
        <View style={styles.itemTextWrap}>
          <Text style={styles.itemLabel}>{label}</Text>
          <Text style={styles.itemDescription}>{description}</Text>
        </View>
      </View>
      <Switch value={value} onValueChange={onChange} thumbColor={colors.white} trackColor={{ false: '#cbced4', true: colors.deepBlue }} />
    </View>
  );
}

type LinkItemProps = {
  icon: React.ComponentProps<typeof Feather>['name'];
  label: string;
  description: string;
  onPress?: () => void;
};

function SettingLinkItem({ icon, label, description, onPress }: LinkItemProps) {
  return (
    <Pressable style={styles.settingItem} onPress={onPress}>
      <View style={styles.itemLeft}>
        <View style={styles.iconWrap}>
          <Feather name={icon} size={20} color={colors.deepBlue} />
        </View>
        <View style={styles.itemTextWrap}>
          <Text style={styles.itemLabel}>{label}</Text>
          <Text style={styles.itemDescription}>{description}</Text>
        </View>
      </View>
      <Feather name="chevron-right" size={20} color={colors.secondaryText} />
    </Pressable>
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
    marginTop: -48,
    gap: 24,
  },
  settingsCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    overflow: 'hidden',
    ...shadows.card,
  },
  groupHeader: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: colors.lightGray,
    borderBottomWidth: 1,
    borderBottomColor: colors.mediumGray,
  },
  groupHeaderText: {
    ...typography.bodySm,
    color: colors.secondaryText,
  },
  itemList: {
    borderTopWidth: 0,
  },
  settingItem: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.mediumGray,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    paddingRight: 10,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: colors.lightGray,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTextWrap: {
    flex: 1,
  },
  itemLabel: {
    ...typography.bodySm,
    color: colors.primaryText,
    marginBottom: 2,
  },
  itemDescription: {
    ...typography.bodyXs,
    color: colors.secondaryText,
  },
  saveBtn: {
    width: '100%',
  },
  logoutBtn: {
    borderColor: colors.errorRed,
    width: '100%',
  },
  versionWrap: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  versionText: {
    ...typography.bodyXs,
    color: colors.secondaryText,
  },
});
