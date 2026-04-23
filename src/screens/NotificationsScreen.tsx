import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMemo, useState, useEffect } from 'react';
import { AppHeader } from '../components/AppHeader';
import { BottomNavigation } from '../components/BottomNavigation';
import { StatusBadge } from '../components/StatusBadge';
import { colors } from '../theme/colors';
import { shadows } from '../theme/shadows';
import { typography } from '../theme/typography';
import { RootStackParamList } from '../types/screens';
import { apiClient } from '../api/client';
import { useLocale } from '../context/LocaleContext';

type Props = NativeStackScreenProps<RootStackParamList, 'Notifications'>;

type FilterKey = 'all' | 'general' | 'regional' | 'financial';

interface NotificationData {
  id: number;
  titre: string;
  message: string;
  date_creation: string;
  lue: boolean;
  type: string;
}

export function NotificationsScreen({ navigation }: Props) {
  const { t } = useLocale();
  const [filter, setFilter] = useState<FilterKey>('all');
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const data = await apiClient<NotificationData[]>('/notifications');
        setNotifications(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchNotifications();
  }, []);

  const unreadCount = notifications.filter((n) => !n.lue).length;

  const filteredNotifications = useMemo(() => {
    if (filter === 'all') {
      return notifications;
    }

    return notifications.filter((notification) => {
      if (filter === 'general' && notification.type === 'SYSTEME') return true;
      if (filter === 'regional' && notification.type === 'REGION') return true;
      if (filter === 'financial' && notification.type === 'PAIEMENT') return true;
      return false;
    });
  }, [filter, notifications]);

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
          <AppHeader
            title={t('notifications.title')}
            onBack={() => navigation.navigate('Home')}
            rightNode={
              unreadCount > 0 ? (
                <StatusBadge label={t('notifications.newCount', { count: unreadCount })} backgroundColor={colors.errorRed} />
              ) : undefined
            }
          />

          <View style={styles.contentWrap}>
            <View style={styles.card}>
              <View style={styles.filterRow}>
                {[
                  { key: 'all' as const, label: t('notifications.all') },
                  { key: 'general' as const, label: t('notifications.general') },
                  { key: 'regional' as const, label: t('notifications.regional') },
                  { key: 'financial' as const, label: t('notifications.finance') },
                ].map((item) => {
                  const active = filter === item.key;
                  return (
                    <Pressable
                      key={item.key}
                      onPress={() => setFilter(item.key)}
                      style={[styles.filterChip, active && styles.filterChipActive]}
                    >
                      <Text style={[styles.filterText, active && styles.filterTextActive]}>{item.label}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.list}>
                {filteredNotifications.map((notification) => {
                  let iconName = 'bell';
                  let iconColor = colors.royalBlue;
                  
                  if (notification.type === 'REGION') {
                    iconName = 'message-square';
                    iconColor = colors.warningOrange;
                  } else if (notification.type === 'PAIEMENT') {
                    iconName = 'dollar-sign';
                    iconColor = colors.successGreen;
                  }

                  return (
                  <View
                    key={notification.id}
                    style={[
                      styles.notificationCard,
                      {
                        borderLeftColor: notification.lue ? colors.mediumGray : colors.royalBlue,
                        backgroundColor: notification.lue ? colors.lightGray : colors.white,
                      },
                      !notification.lue ? shadows.sm : null,
                    ]}
                  >
                    <View style={styles.notificationRow}>
                      <View style={[styles.iconWrap, { backgroundColor: `${iconColor}15` }]}> 
                        <Feather name={iconName as any} size={20} color={iconColor} />
                      </View>

                      <View style={styles.notificationBody}>
                        <View style={styles.notificationTitleRow}>
                          <Text style={styles.notificationTitle}>{notification.titre}</Text>
                          {!notification.lue ? <View style={styles.unreadDot} /> : null}
                        </View>
                        <Text style={styles.notificationText}>{notification.message}</Text>
                        <Text style={styles.notificationTime}>{new Date(notification.date_creation).toLocaleString()}</Text>
                      </View>
                    </View>
                  </View>
                )})}
              </View>
            </View>
          </View>
        </ScrollView>

        <BottomNavigation active="Notifications" onNavigate={navigation.navigate} />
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
    paddingBottom: 92,
  },
  contentWrap: {
    paddingHorizontal: 24,
    marginTop: -48,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    overflow: 'hidden',
    ...shadows.card,
  },
  filterRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.mediumGray,
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  filterChip: {
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 2,
    borderBottomWidth: 2,
    borderBottomColor: colors.transparent,
  },
  filterChipActive: {
    borderBottomColor: colors.deepBlue,
    backgroundColor: '#0E2A4710',
  },
  filterText: {
    ...typography.bodySm,
    color: colors.secondaryText,
  },
  filterTextActive: {
    color: colors.deepBlue,
  },
  list: {
    padding: 16,
    gap: 12,
  },
  notificationCard: {
    borderLeftWidth: 4,
    borderRadius: 12,
    padding: 16,
  },
  notificationRow: {
    flexDirection: 'row',
    gap: 12,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationBody: {
    flex: 1,
  },
  notificationTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  notificationTitle: {
    ...typography.bodySm,
    color: colors.primaryText,
    flex: 1,
    paddingRight: 8,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.royalBlue,
    marginTop: 6,
  },
  notificationText: {
    ...typography.bodyXs,
    color: colors.secondaryText,
    lineHeight: 18,
    marginBottom: 8,
  },
  notificationTime: {
    ...typography.bodyXs,
    color: colors.secondaryText,
  },
});
