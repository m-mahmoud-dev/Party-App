import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, ActivityIndicator, Linking, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMemo, useState, useEffect } from 'react';
import { AppButton } from '../components/AppButton';
import { AppHeader } from '../components/AppHeader';
import { API_BASE_URL, apiClient } from '../api/client';
import { useLocale } from '../context/LocaleContext';
import { colors } from '../theme/colors';
import { shadows } from '../theme/shadows';
import { typography } from '../theme/typography';
import { RootStackParamList } from '../types/screens';

type Props = NativeStackScreenProps<RootStackParamList, 'Documents'>;

type DocItem = {
  id: number;
  titre: string;
  type: string;
  url: string;
  lecture_seule: boolean;
  description?: string;
};

export function DocumentsScreen({ navigation }: Props) {
  const { t } = useLocale();
  const [selectedDocId, setSelectedDocId] = useState<number | null>(null);
  const [documents, setDocuments] = useState<DocItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDocs = async () => {
      try {
        const data = await apiClient<DocItem[]>('/documents');
        setDocuments(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchDocs();
  }, []);

  const selectedDoc = useMemo(() => documents.find((doc) => doc.id === selectedDocId) ?? null, [selectedDocId, documents]);

  const openDocument = async (doc: DocItem) => {
    const documentUrl = doc.url.startsWith('http') ? doc.url : `${API_BASE_URL}${doc.url}`;

    try {
      await Linking.openURL(documentUrl);
    } catch {
      Alert.alert(t('documents.unavailable'), t('documents.unavailableMessage', { title: doc.titre }), [{ text: t('common.ok') }]);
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
          <AppHeader title={t('documents.title')} onBack={() => navigation.navigate('Home')} />

          <View style={styles.contentWrap}>
            <View style={styles.card}>
              <View style={styles.list}>
                {documents.map((doc) => (
                  <View key={doc.id} style={styles.docRow}>
                    <View style={styles.docMain}>
                      <View style={[styles.docIconWrap, doc.lecture_seule && styles.docIconLocked]}>
                        <Feather
                          name={doc.lecture_seule ? 'lock' : 'file-text'}
                          size={20}
                          color={doc.lecture_seule ? colors.secondaryText : colors.royalBlue}
                        />
                      </View>

                      <View style={styles.docInfo}>
                        <Text style={styles.docName}>{doc.titre}</Text>
                        <View style={styles.docMetaRow}>
                          <Text style={styles.docMeta}>{doc.type}</Text>
                          <Text style={styles.dot}>•</Text>
                          <Text style={styles.docMeta}>{doc.url}</Text>
                        </View>
                      </View>
                    </View>

                    <View style={styles.actionsWrap}>
                      <Pressable style={styles.viewButton} onPress={() => openDocument(doc)}>
                        <Feather name="external-link" size={16} color={colors.royalBlue} />
                        <Text style={styles.viewText}>{t('common.open')}</Text>
                      </Pressable>
                      <Pressable style={styles.viewButton} onPress={() => setSelectedDocId(doc.id)}>
                        <Feather name="info" size={16} color={colors.secondaryText} />
                        <Text style={[styles.viewText, styles.secondaryViewText]}>{t('common.details')}</Text>
                      </Pressable>
                    </View>
                  </View>
                ))}
              </View>

              <View style={styles.noticeCard}>
                <Feather name="lock" size={16} color={colors.warningOrange} style={styles.noticeIcon} />
                <Text style={styles.noticeText}>
                  {t('documents.notice')}
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>

        <Modal visible={Boolean(selectedDoc)} transparent animationType="fade" onRequestClose={() => setSelectedDocId(null)}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>{selectedDoc?.titre}</Text>
              <Text style={styles.modalSubtitle}>{selectedDoc?.type}</Text>

              <View style={styles.modalBodyCard}>
                <Text style={styles.modalContent}>{selectedDoc?.description ?? t('documents.noPreview')}</Text>
                <Text style={styles.modalPath}>{t('documents.file')}: {selectedDoc?.url}</Text>
              </View>

              <View style={styles.readOnlyRow}>
                <Feather name={selectedDoc?.lecture_seule ? 'lock' : 'file-text'} size={12} color={colors.secondaryText} />
                <Text style={styles.readOnlyText}>
                  {selectedDoc?.lecture_seule ? t('documents.readOnlyDocument') : t('documents.previewMetadata')}
                </Text>
              </View>

              {selectedDoc ? <AppButton label={t('documents.openDocument')} onPress={() => openDocument(selectedDoc)} style={styles.modalOpenButton} /> : null}
              <AppButton label={t('common.close')} variant="outline" onPress={() => setSelectedDocId(null)} style={styles.modalCloseButton} />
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
  list: {
    gap: 12,
  },
  docRow: {
    backgroundColor: colors.lightGray,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  docMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  docIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docIconLocked: {
    backgroundColor: colors.mediumGray,
  },
  docInfo: {
    flex: 1,
  },
  docName: {
    ...typography.bodySm,
    color: colors.primaryText,
    marginBottom: 4,
  },
  docMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  docMeta: {
    ...typography.bodyXs,
    color: colors.secondaryText,
    flexShrink: 1,
  },
  dot: {
    ...typography.bodyXs,
    color: colors.mediumGray,
  },
  actionsWrap: {
    alignItems: 'flex-end',
    gap: 6,
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  viewText: {
    ...typography.bodySm,
    color: colors.royalBlue,
  },
  secondaryViewText: {
    color: colors.secondaryText,
  },
  noticeCard: {
    marginTop: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(237,108,2,0.2)',
    backgroundColor: '#ED6C0215',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  noticeIcon: {
    marginTop: 2,
    marginRight: 8,
  },
  noticeText: {
    ...typography.bodyXs,
    color: colors.secondaryText,
    flex: 1,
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
    maxHeight: '80%',
    ...shadows.lg,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.primaryText,
  },
  modalSubtitle: {
    ...typography.bodySm,
    color: colors.secondaryText,
    marginTop: 4,
    marginBottom: 16,
  },
  modalBodyCard: {
    backgroundColor: colors.lightGray,
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  modalContent: {
    ...typography.bodySm,
    color: colors.primaryText,
    lineHeight: 22,
  },
  modalPath: {
    ...typography.bodyXs,
    color: colors.secondaryText,
  },
  readOnlyRow: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  readOnlyText: {
    ...typography.bodyXs,
    color: colors.secondaryText,
  },
  modalOpenButton: {
    marginTop: 14,
  },
  modalCloseButton: {
    marginTop: 10,
  },
});
