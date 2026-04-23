import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';
import { Alert, Linking, ScrollView, StyleSheet, Text, View, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMemo, useState, useEffect } from 'react';
import MapView, { Callout, Marker, Region } from 'react-native-maps';
import { AppButton } from '../components/AppButton';
import { AppHeader } from '../components/AppHeader';
import { AppInput } from '../components/AppInput';
import { apiClient } from '../api/client';
import { useLocale } from '../context/LocaleContext';
import { colors } from '../theme/colors';
import { shadows } from '../theme/shadows';
import { typography } from '../theme/typography';
import { RootStackParamList } from '../types/screens';

type Props = NativeStackScreenProps<RootStackParamList, 'Map'>;

type ViewMode = 'map' | 'list';

interface HeadquartersLocation {
  id: number;
  name: string;
  region: string;
  address: string;
  phone: string;
  hours: string;
  distance: string;
  latitude?: number | null;
  longitude?: number | null;
  isPrimary?: boolean;
  directionsUrl: string;
}

function buildMapRegion(locations: HeadquartersLocation[]): Region | null {
  const mappableLocations = locations.filter(
    (location): location is HeadquartersLocation & { latitude: number; longitude: number } =>
      typeof location.latitude === 'number' && typeof location.longitude === 'number',
  );

  if (mappableLocations.length === 0) {
    return null;
  }

  const latitudes = mappableLocations.map((location) => location.latitude);
  const longitudes = mappableLocations.map((location) => location.longitude);
  const minLatitude = Math.min(...latitudes);
  const maxLatitude = Math.max(...latitudes);
  const minLongitude = Math.min(...longitudes);
  const maxLongitude = Math.max(...longitudes);

  return {
    latitude: (minLatitude + maxLatitude) / 2,
    longitude: (minLongitude + maxLongitude) / 2,
    latitudeDelta: Math.max(0.2, (maxLatitude - minLatitude) * 1.8 || 0.25),
    longitudeDelta: Math.max(0.2, (maxLongitude - minLongitude) * 1.8 || 0.25),
  };
}

export function MapScreen({ navigation }: Props) {
  const { t } = useLocale();
  const [viewMode, setViewMode] = useState<ViewMode>('map');
  const [searchQuery, setSearchQuery] = useState('');
  const [headquarters, setHeadquarters] = useState<HeadquartersLocation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLocations = async () => {
      try {
        const data = await apiClient<{ locations: HeadquartersLocation[] }>('/headquarters');
        setHeadquarters(data.locations);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchLocations();
  }, []);

  const filteredHQ = useMemo(
    () =>
      headquarters.filter((hq) => {
        const query = searchQuery.toLowerCase();
        return hq.name.toLowerCase().includes(query) || hq.region.toLowerCase().includes(query);
      }),
    [headquarters, searchQuery],
  );
  const mapRegion = useMemo(() => buildMapRegion(filteredHQ), [filteredHQ]);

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
          <View style={styles.headerBlock}>
          <AppHeader title={t('map.title')} onBack={() => navigation.navigate('Home')} bottomPadding={24} />
            <View style={styles.searchWrap}>
              <View style={styles.searchIconWrap}>
                <Feather name="search" size={20} color={colors.secondaryText} />
              </View>
              <AppInput
                placeholder={t('map.searchPlaceholder')}
                value={searchQuery}
                onChangeText={setSearchQuery}
                style={styles.searchInputText}
              />
            </View>
          </View>

          <View style={styles.contentWrap}>
            <View style={styles.card}>
              <View style={styles.viewToggleRow}>
                <Text style={styles.locationsFound}>{t('map.locationsFound', { count: filteredHQ.length })}</Text>
                <View style={styles.toggleButtons}>
                  <AppButton
                    label={t('map.map')}
                    variant={viewMode === 'map' ? 'primary' : 'outline'}
                    style={styles.toggleBtn}
                    height={36}
                    onPress={() => setViewMode('map')}
                  />
                  <AppButton
                    label={t('map.list')}
                    variant={viewMode === 'list' ? 'primary' : 'outline'}
                    style={styles.toggleBtn}
                    height={36}
                    onPress={() => setViewMode('list')}
                  />
                </View>
              </View>

              {viewMode === 'map' ? (
                mapRegion ? (
                  <MapView style={styles.mapView} initialRegion={mapRegion}>
                    {filteredHQ
                      .filter(
                        (hq): hq is HeadquartersLocation & { latitude: number; longitude: number } =>
                          typeof hq.latitude === 'number' && typeof hq.longitude === 'number',
                      )
                      .map((hq) => (
                        <Marker
                          key={hq.id}
                          coordinate={{ latitude: hq.latitude, longitude: hq.longitude }}
                          pinColor={hq.isPrimary ? colors.errorRed : colors.royalBlue}
                          title={hq.name}
                          description={hq.address}
                        >
                          <Callout tooltip={false}>
                            <View style={styles.callout}>
                              <Text style={styles.calloutTitle}>{hq.name}</Text>
                              <Text style={styles.calloutSubtitle}>{hq.region}</Text>
                              <Text style={styles.calloutBody}>{hq.address}</Text>
                            </View>
                          </Callout>
                        </Marker>
                      ))}
                  </MapView>
                ) : (
                  <View style={styles.mapFallback}>
                    <Feather name="map-pin" size={24} color={colors.secondaryText} />
                    <Text style={styles.mapFallbackText}>{t('map.noCoordinates')}</Text>
                  </View>
                )
              ) : null}

              <View style={styles.locationList}>
                {filteredHQ.map((hq) => (
                  <View key={hq.id} style={styles.locationCard}>
                    <View style={styles.locationTopRow}>
                      <View>
                        <Text style={styles.locationName}>{hq.name}</Text>
                        <Text style={styles.locationRegion}>{hq.region}</Text>
                      </View>
                      <Text style={styles.distanceTag}>{hq.distance}</Text>
                    </View>

                    <View style={styles.metaList}>
                      <View style={styles.metaItem}>
                        <Feather name="map-pin" size={16} color={colors.secondaryText} />
                        <Text style={styles.metaText}>{hq.address}</Text>
                      </View>
                      <View style={styles.metaItem}>
                        <Feather name="phone" size={16} color={colors.secondaryText} />
                        <Text style={styles.metaText}>{hq.phone}</Text>
                      </View>
                      <View style={styles.metaItem}>
                        <Feather name="clock" size={16} color={colors.secondaryText} />
                        <Text style={styles.metaText}>{hq.hours}</Text>
                      </View>
                    </View>

                    <View style={styles.actionsRow}>
                      <AppButton
                        label={t('map.getDirections')}
                        variant="outline"
                        style={styles.actionBtn}
                        height={32}
                        onPress={async () => {
                          try {
                            await Linking.openURL(hq.directionsUrl);
                          } catch {
                            Alert.alert(t('map.directionsUnavailable'), t('map.directionsUnavailableMessage', { name: hq.name }), [{ text: t('common.ok') }]);
                          }
                        }}
                      />
                      <AppButton
                        label={t('map.call')}
                        style={styles.actionBtn}
                        height={32}
                        onPress={async () => {
                          try {
                            await Linking.openURL(`tel:${hq.phone.replace(/\s/g, '')}`);
                          } catch {
                            Alert.alert(t('map.callUnavailable'), t('map.callUnavailableMessage', { phone: hq.phone }), [{ text: t('common.ok') }]);
                          }
                        }}
                      />
                    </View>
                  </View>
                ))}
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
    paddingBottom: 20,
  },
  searchWrap: {
    marginHorizontal: 24,
    position: 'relative',
  },
  searchIconWrap: {
    position: 'absolute',
    left: 16,
    top: 14,
    zIndex: 1,
  },
  searchInputText: {
    paddingLeft: 28,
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
  viewToggleRow: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.mediumGray,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  locationsFound: {
    ...typography.bodySm,
    color: colors.secondaryText,
  },
  toggleButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  toggleBtn: {
    paddingHorizontal: 12,
    minWidth: 76,
  },
  mapView: {
    height: 256,
  },
  mapFallback: {
    height: 256,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.lightGray,
  },
  mapFallbackText: {
    ...typography.bodySm,
    color: colors.secondaryText,
    textAlign: 'center',
    paddingHorizontal: 24,
  },
  callout: {
    minWidth: 180,
    maxWidth: 220,
    borderRadius: 12,
    backgroundColor: colors.white,
    padding: 12,
    ...shadows.sm,
  },
  calloutTitle: {
    ...typography.bodySm,
    color: colors.primaryText,
    marginBottom: 2,
  },
  calloutSubtitle: {
    ...typography.bodyXs,
    color: colors.royalBlue,
    marginBottom: 4,
  },
  calloutBody: {
    ...typography.bodyXs,
    color: colors.secondaryText,
  },
  locationList: {
    padding: 16,
    gap: 12,
  },
  locationCard: {
    backgroundColor: colors.lightGray,
    borderRadius: 12,
    padding: 16,
  },
  locationTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  locationName: {
    ...typography.bodySm,
    color: colors.primaryText,
    marginBottom: 4,
  },
  locationRegion: {
    ...typography.bodyXs,
    color: colors.secondaryText,
  },
  distanceTag: {
    ...typography.bodyXs,
    color: colors.royalBlue,
    backgroundColor: '#1E4E8C15',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  metaList: {
    gap: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  metaText: {
    ...typography.bodyXs,
    color: colors.secondaryText,
    flex: 1,
  },
  actionsRow: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.mediumGray,
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    flex: 1,
  },
});
