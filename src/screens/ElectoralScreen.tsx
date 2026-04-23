import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '../components/AppButton';
import { AppHeader } from '../components/AppHeader';
import { StatusBadge } from '../components/StatusBadge';
import { apiClient } from '../api/client';
import { useLocale } from '../context/LocaleContext';
import { colors } from '../theme/colors';
import { shadows } from '../theme/shadows';
import { typography } from '../theme/typography';
import { RootStackParamList } from '../types/screens';

type Props = NativeStackScreenProps<RootStackParamList, 'Electoral'>;

interface ElectoralResponse {
  authorization: {
    status: string;
    memberSinceYear: number;
    message: string;
  };
  eligibilityRules: Array<{
    key: string;
    label: string;
    satisfied: boolean | null;
    note?: string;
  }>;
  upcomingElections: Array<{
    id: number;
    title: string;
    region: string;
    date: string;
    status: string;
  }>;
  availablePositions: Array<{
    id: string;
    title: string;
    partyGroup: string;
    applicationDeadline: string;
    status: 'open' | 'closed';
    canApply: boolean;
    alreadyApplied: boolean;
    actionLabel: string;
  }>;
  participation: Array<{
    id: number;
    election: string;
    role: string;
    date: string;
    status: string;
  }>;
  applications: Array<{
    id: number;
    positionId: string;
    submittedAt: string;
    status: string;
  }>;
  notice: string;
}

export function ElectoralScreen({ navigation }: Props) {
  const { t } = useLocale();
  const [data, setData] = useState<ElectoralResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  useEffect(() => {
    const fetchElectoral = async () => {
      try {
        const response = await apiClient<ElectoralResponse>('/electoral');
        setData(response);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchElectoral();
  }, []);

  const handleApply = async (positionId: string, positionTitle: string) => {
    setSubmittingId(positionId);
    try {
      const response = await apiClient<{
        message: string;
        application: {
          id: number;
          positionId: string;
          submittedAt: string;
          status: string;
        };
      }>('/electoral', {
        method: 'POST',
        data: { positionId },
      });

      setData((current) => {
        if (!current) {
          return current;
        }

        return {
          ...current,
          availablePositions: current.availablePositions.map((position) =>
            position.id === positionId
              ? {
                  ...position,
                  alreadyApplied: true,
                  canApply: false,
                  actionLabel: 'Application Submitted',
                }
              : position,
          ),
          applications: [response.application, ...current.applications],
        };
      });

      Alert.alert(t('electoral.submittedTitle'), t('electoral.submittedMessage', { title: positionTitle }), [{ text: t('common.ok') }]);
    } catch (error: any) {
      Alert.alert(t('electoral.failedTitle'), error.message || t('electoral.failedMessage'));
    } finally {
      setSubmittingId(null);
    }
  };

  if (loading || !data) {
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
          <View style={styles.headerBlock}>
            <AppHeader title={t('electoral.title')} subtitle={t('electoral.subtitle')} onBack={() => navigation.navigate('Home')} bottomPadding={96} />
          </View>

          <View style={styles.contentWrap}>
            <View style={styles.authorizedCard}>
              <View style={styles.authTopRow}>
                <Feather name="check-square" size={24} color={colors.white} />
                <View style={styles.authTextWrap}>
                  <Text style={styles.authTitle}>{t('electoral.rights')}</Text>
                  <Text style={styles.authDescription}>{data.authorization.message}</Text>
                </View>
              </View>

              <View style={styles.authFooter}>
                <View>
                  <Text style={styles.authLabel}>Status</Text>
                  <StatusBadge label={data.authorization.status} />
                </View>
                <View>
                  <Text style={styles.authLabel}>Member Since</Text>
                  <Text style={styles.authValue}>{data.authorization.memberSinceYear}</Text>
                </View>
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.cardTitle}>{t('electoral.upcoming')}</Text>
                <Feather name="calendar" size={20} color={colors.secondaryText} />
              </View>

              <View style={styles.sectionList}>
                {data.upcomingElections.map((election) => (
                  <View key={election.id} style={[styles.electionItem, { borderLeftColor: election.status === 'Nominations Open' ? colors.successGreen : colors.warningOrange }]}>
                    <View style={styles.electionTopRow}>
                      <View style={styles.electionTextWrap}>
                        <Text style={styles.electionTitle}>{election.title}</Text>
                        <Text style={styles.electionRegion}>{election.region}</Text>
                      </View>

                      <View style={styles.electionStatusWrap}>
                        <StatusBadge
                          label={election.status}
                          backgroundColor={`${election.status === 'Nominations Open' ? colors.successGreen : colors.warningOrange}15`}
                          textColor={election.status === 'Nominations Open' ? colors.successGreen : colors.warningOrange}
                        />
                      </View>
                    </View>

                    <View style={styles.dateRow}>
                      <Feather name="calendar" size={12} color={colors.secondaryText} />
                      <Text style={styles.dateText}>{new Date(election.date).toLocaleDateString()}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.cardTitle}>{t('electoral.eligibility')}</Text>
                <Feather name="shield" size={20} color={colors.secondaryText} />
              </View>

              <View style={styles.eligibilityCard}>
                {data.eligibilityRules.map((rule) => (
                  <View key={rule.key} style={styles.ruleBlock}>
                    <View style={styles.ruleRow}>
                      <Feather
                        name={rule.satisfied === null ? 'help-circle' : rule.satisfied ? 'check-circle' : 'x-circle'}
                        size={14}
                        color={rule.satisfied === null ? colors.warningOrange : rule.satisfied ? colors.successGreen : colors.errorRed}
                      />
                      <Text style={styles.ruleText}>{rule.label}</Text>
                    </View>
                    {rule.note ? <Text style={styles.ruleNote}>{rule.note}</Text> : null}
                  </View>
                ))}
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.cardTitle}>{t('electoral.positions')}</Text>
                <Feather name="briefcase" size={20} color={colors.secondaryText} />
              </View>

              <View style={styles.sectionList}>
                {data.availablePositions.map((position) => {
                  const isSubmitted = position.alreadyApplied;
                  const badgeColor = position.status === 'open' ? colors.successGreen : colors.errorRed;

                  return (
                    <View key={position.id} style={[styles.electionItem, { borderLeftColor: badgeColor }]}>
                      <View style={styles.electionTopRow}>
                        <View style={styles.electionTextWrap}>
                          <Text style={styles.electionTitle}>{position.title}</Text>
                          <Text style={styles.electionRegion}>{position.partyGroup}</Text>
                        </View>

                        <StatusBadge
                          label={position.status === 'open' ? t('electoral.open') : t('electoral.closed')}
                          backgroundColor={`${badgeColor}15`}
                          textColor={badgeColor}
                        />
                      </View>

                      <View style={styles.dateRow}>
                        <Feather name="clock" size={12} color={colors.secondaryText} />
                        <Text style={styles.dateText}>{t('electoral.deadline')}: {new Date(position.applicationDeadline).toLocaleDateString()}</Text>
                      </View>

                      {isSubmitted ? (
                        <StatusBadge outlined label={t('electoral.applicationSubmitted')} borderColor={colors.successGreen} textColor={colors.successGreen} />
                      ) : (
                        <AppButton
                          label={submittingId === position.id ? t('electoral.submitting') : position.actionLabel}
                          onPress={position.canApply && position.status === 'open' ? () => handleApply(position.id, position.title) : undefined}
                          variant={position.canApply && position.status === 'open' ? 'primary' : 'outline'}
                          style={styles.detailsBtn}
                          height={36}
                          disabled={submittingId === position.id}
                        />
                      )}
                    </View>
                  );
                })}
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.cardTitle}>{t('electoral.participation')}</Text>
                <Feather name="users" size={20} color={colors.secondaryText} />
              </View>

              <View style={styles.sectionList}>
                {data.participation.map((record) => (
                  <View key={record.id} style={styles.participationItem}>
                    <View>
                      <Text style={styles.participationTitle}>{record.election}</Text>
                      <View style={styles.participationMetaRow}>
                        <Text style={styles.participationMeta}>{record.role}</Text>
                        <Text style={styles.participationMeta}>•</Text>
                        <Text style={styles.participationMeta}>{new Date(record.date).toLocaleDateString()}</Text>
                      </View>
                    </View>
                    <StatusBadge outlined label={record.status} borderColor={colors.successGreen} textColor={colors.successGreen} />
                  </View>
                ))}
              </View>
            </View>

            <View style={styles.noticeCard}>
              <Feather name="shield" size={20} color={colors.deepBlue} style={styles.noticeIcon} />
              <View>
                <Text style={styles.noticeTitle}>{t('electoral.integrity')}</Text>
                <Text style={styles.noticeBody}>{data.notice}</Text>
              </View>
            </View>
          </View>
        </ScrollView>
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
    paddingBottom: 24,
  },
  headerBlock: {
    backgroundColor: colors.deepBlue,
  },
  contentWrap: {
    paddingHorizontal: 24,
    marginTop: -64,
    gap: 24,
  },
  authorizedCard: {
    backgroundColor: colors.royalBlue,
    borderRadius: 16,
    padding: 24,
    ...shadows.card,
  },
  authTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 12,
  },
  authTextWrap: {
    flex: 1,
  },
  authTitle: {
    ...typography.body,
    color: colors.white,
    marginBottom: 4,
  },
  authDescription: {
    ...typography.bodySm,
    color: 'rgba(255,255,255,0.8)',
  },
  authFooter: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
    paddingTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  authLabel: {
    ...typography.bodyXs,
    color: 'rgba(255,255,255,0.6)',
    marginBottom: 4,
  },
  authValue: {
    ...typography.bodySm,
    color: colors.white,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 24,
    ...shadows.card,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    ...typography.body,
    color: colors.primaryText,
    fontWeight: '500',
  },
  sectionList: {
    gap: 12,
  },
  eligibilityCard: {
    backgroundColor: colors.lightGray,
    borderRadius: 12,
    padding: 16,
    gap: 10,
  },
  ruleBlock: {
    gap: 4,
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ruleText: {
    ...typography.bodyXs,
    color: colors.secondaryText,
  },
  ruleNote: {
    ...typography.bodyXs,
    color: colors.secondaryText,
    paddingLeft: 22,
  },
  electionItem: {
    backgroundColor: colors.lightGray,
    borderRadius: 12,
    borderLeftWidth: 4,
    padding: 16,
  },
  electionTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
    gap: 8,
  },
  electionTextWrap: {
    flex: 1,
  },
  electionStatusWrap: {
    flexShrink: 0,
  },
  electionTitle: {
    ...typography.bodySm,
    color: colors.primaryText,
    marginBottom: 4,
  },
  electionRegion: {
    ...typography.bodyXs,
    color: colors.secondaryText,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  dateText: {
    ...typography.bodyXs,
    color: colors.secondaryText,
  },
  detailsBtn: {
    width: '100%',
  },
  participationItem: {
    backgroundColor: colors.lightGray,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  participationTitle: {
    ...typography.bodySm,
    color: colors.primaryText,
    marginBottom: 4,
  },
  participationMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  participationMeta: {
    ...typography.bodyXs,
    color: colors.secondaryText,
  },
  noticeCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.mediumGray,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    ...shadows.sm,
  },
  noticeIcon: {
    marginRight: 12,
    marginTop: 2,
  },
  noticeTitle: {
    ...typography.bodySm,
    color: colors.primaryText,
    marginBottom: 4,
  },
  noticeBody: {
    ...typography.bodyXs,
    color: colors.secondaryText,
    lineHeight: 18,
    maxWidth: 280,
  },
});
