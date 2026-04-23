import React, { useState, useEffect } from 'react';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';
import { Alert, ScrollView, StyleSheet, Text, View, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '../components/AppButton';
import { AppHeader } from '../components/AppHeader';
import { AppInput } from '../components/AppInput';
import { BottomNavigation } from '../components/BottomNavigation';
import { apiClient } from '../api/client';
import { useLocale } from '../context/LocaleContext';
import { colors } from '../theme/colors';
import { shadows } from '../theme/shadows';
import { typography } from '../theme/typography';
import { RootStackParamList } from '../types/screens';

type Props = NativeStackScreenProps<RootStackParamList, 'Profile'>;

interface ProfileData {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  numero_national: string;
  role: {
    nom: string;
  };
  membre: {
    numero_adhesion: string;
    federation: string;
  };
}

export function ProfileScreen({ navigation }: Props) {
  const { t } = useLocale();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [federation, setFederation] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await apiClient<ProfileData>('/profile');
        setProfile(data);
        setEmail(data.email || '');
        setPhone(data.telephone || '');
        setFederation(data.membre?.federation || '');
      } catch (err) {
        Alert.alert(t('common.error'), t('profile.failedLoad'));
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [t]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await apiClient<{ message: string; profile?: ProfileData }>('/profile', {
        method: 'PUT',
        data: { email, telephone: phone, federation },
      });
      if (response.profile) {
        setProfile(response.profile);
      }
      Alert.alert(t('profile.profileUpdated'), t('profile.profileUpdatedMessage'));
    } catch (err: any) {
      Alert.alert(t('common.error'), err.message || t('profile.failedUpdate'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.safeArea, styles.loadingWrap]}>
        <ActivityIndicator size="large" color={colors.deepBlue} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <AppHeader title={t('profile.title')} onBack={() => navigation.navigate('Home')} />

          <View style={styles.contentWrap}>
            <View style={styles.card}>
              <View style={styles.avatarSection}>
                <View style={styles.avatarCircle}>
                  <Feather name="user" size={48} color={colors.deepBlue} />
                </View>
                <Text style={styles.memberId}>{t('profile.memberId')}: {profile?.membre?.numero_adhesion || t('profile.unknown')}</Text>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>{t('profile.fullName')}</Text>
                <AppInput defaultValue={`${profile?.prenom || ''} ${profile?.nom || ''}`.trim()} editable={false} disabledStyle />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>{t('profile.emailAddress')}</Text>
                <AppInput value={email} onChangeText={setEmail} keyboardType="email-address" />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>{t('profile.phoneNumber')}</Text>
                <AppInput value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>{t('profile.federation')}</Text>
                <AppInput value={federation} onChangeText={setFederation} />
              </View>

              <View style={styles.rowTwoCols}>
                <View style={styles.col}>
                  <Text style={styles.label}>{t('profile.nationalId')}</Text>
                  <AppInput defaultValue={profile?.numero_national ? '••••••••' : t('profile.notAvailable')} editable={false} disabledStyle />
                </View>

                <View style={styles.col}>
                  <Text style={styles.label}>{t('profile.role')}</Text>
                  <AppInput defaultValue={profile?.role?.nom || t('profile.notAvailable')} editable={false} disabledStyle />
                </View>
              </View>
            </View>
          </View>
        </ScrollView>

        <View style={styles.saveWrap}>
          <AppButton label={saving ? t('common.saving') : t('common.saveChanges')} style={styles.saveButton} onPress={handleSave} disabled={saving} />
        </View>

        <BottomNavigation active="Profile" onNavigate={navigation.navigate} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.lightGray,
  },
  loadingWrap: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    flex: 1,
    backgroundColor: colors.lightGray,
  },
  scrollContent: {
    paddingBottom: 180,
  },
  contentWrap: {
    paddingHorizontal: 24,
    marginTop: -48,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 24,
    ...shadows.card,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  avatarCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.lightGray,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  memberId: {
    ...typography.bodySm,
    color: colors.secondaryText,
  },
  fieldGroup: {
    marginBottom: 24,
  },
  label: {
    ...typography.body,
    color: colors.primaryText,
    fontWeight: '500',
    marginBottom: 8,
  },
  rowTwoCols: {
    flexDirection: 'row',
    gap: 16,
  },
  col: {
    flex: 1,
  },
  saveWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 84,
    paddingHorizontal: 24,
    paddingBottom: 16,
    backgroundColor: colors.lightGray,
  },
  saveButton: {
    width: '100%',
  },
});
