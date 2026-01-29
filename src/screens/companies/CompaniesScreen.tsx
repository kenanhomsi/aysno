import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, ScrollView, Modal, TextInput, TouchableOpacity, Pressable, ActivityIndicator, Alert, TextStyle, RefreshControl, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ScreenShell from '../../components/ScreenShell';
import FadeInUp from '../../components/FadeInUp';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../state/ThemeContext';
import { useCompaniesQuery } from '../../queries/companies/queries';
import { useCreateCompany, useUpdateCompany, useDeleteCompany } from '../../queries/companies/mutations';
import { useAuth } from '../../hooks/useAuth';
import { Company } from '../../types/database';
import { geocodeAddress, reverseGeocode } from '../../utils/geocoding';
import LocationPickerMap from '../../components/LocationPickerMap';
import { useToast } from '../../context/ToastContext';
import { useConfirmDeleteWithUndo } from '../../hooks/useConfirmDeleteWithUndo';
import TableFilter, { TableFilterState } from '../../components/TableFilter';
import FilterModal from '../../components/FilterModal';
import { formatDateDisplay } from '../../utils/dateHelpers';
import { useResponsive } from '../../utils/responsive';
import UserMultiSelectModal from '../../components/UserMultiSelectModal';
import { supabase, isSupabaseConfigured } from '../../utils/supabase';
import { ACCENT, sharedStyles, getInitial } from '../../styles/designSystem';
// Size badge config
const getSizeConfig = (size: string | null) => {
  const configs: Record<string, { bg: string; text: string; label: string }> = {
    large: { bg: `${ACCENT.emerald}20`, text: ACCENT.emerald, label: 'Large' },
    medium: { bg: `${ACCENT.sky}20`, text: ACCENT.sky, label: 'Medium' },
    small: { bg: `${ACCENT.amber}20`, text: ACCENT.amber, label: 'Small' },
  };
  return configs[size || ''] || { bg: `${ACCENT.slate}20`, text: ACCENT.slate, label: size || '-' };
};

// Skeleton Card Component
const SkeletonCard = ({ colors }: { colors: any }) => (
  <View style={[styles.card, styles.mobileCard, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
    <View style={[styles.mobileCardAccent, { backgroundColor: colors.cardBorder }]} />
    <View style={styles.mobileCardContent}>
      <View style={styles.mobileCardRow}>
        <View style={[styles.mobileAvatar, { backgroundColor: colors.cardBorder }]} />
        <View style={styles.mobileInfo}>
          <View style={[{ width: '70%', height: 14, borderRadius: 7, backgroundColor: colors.cardBorder }]} />
          <View style={[{ width: '40%', height: 10, borderRadius: 5, backgroundColor: colors.cardBorder, marginTop: 6 }]} />
        </View>
        <View style={[{ width: 60, height: 24, borderRadius: 12, backgroundColor: colors.cardBorder }]} />
      </View>
    </View>
  </View>
);

export default function CompaniesScreen() {
  const [filters, setFilters] = useState<TableFilterState>({
    search: '',
    fromDate: '',
    toDate: '',
  });

  const {
    data: companiesData,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    error: companiesError,
    refetch
  } = useCompaniesQuery(filters);

  // Flatten pages from infinite query
  const companies = companiesData?.pages.flatMap(page => page.data) ?? [];
  const totalCount = companiesData?.pages[0]?.count ?? null;
  const loading = isLoading;
  const loadingMore = isFetchingNextPage;
  const hasMore = hasNextPage ?? false;

  const createCompanyMutation = useCreateCompany();
  const updateCompanyMutation = useUpdateCompany();
  const deleteCompanyMutation = useDeleteCompany();

  const isCreating = createCompanyMutation.isPending;
  const isUpdating = updateCompanyMutation.isPending;
  const updateCompany = (id: string, updates: any) => updateCompanyMutation.mutateAsync({ id, updates });

  const { user, appUser } = useAuth();
  const { showError } = useToast();
  const lastErrorMessageRef = useRef<string | null>(null);

  // React Query handles refetching automatically, no need for useFocusEffect

  useEffect(() => {
    const msg = (companiesError as any)?.message as string | undefined;
    if (msg && msg !== lastErrorMessageRef.current) {
      lastErrorMessageRef.current = msg;
      showError(msg);
    }
  }, [companiesError, showError]);

  const { confirmDeleteWithUndo } = useConfirmDeleteWithUndo();
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [userSelectModalVisible, setUserSelectModalVisible] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [form, setForm] = useState({
    name: '',
    industry: '',
    size_label: '',
    country: '',
    website: '',
    phone: '',
    email: '',
    city: '',
    address: '',
    status: 'prospect',
    source: '',
    latitude: null as number | null,
    longitude: null as number | null,
  });

  const { t, i18n } = useTranslation();
  const { colors, isDark } = useTheme();
  const { shouldUseMobileFilter, isSmallScreen } = useResponsive();
  const isRTL = i18n.language === 'ar';
  const baseTextDirection: TextStyle = { writingDirection: isRTL ? 'rtl' : 'ltr' };
  const startTextAlign: TextStyle = { ...baseTextDirection, textAlign: isRTL ? 'right' : 'left' };
  const endTextAlign: TextStyle = { ...baseTextDirection, textAlign: isRTL ? 'left' : 'right' };
  const isAdmin = appUser?.role === 'admin' || appUser?.role === 'super-admin';
  const isDataEntry = appUser?.role === 'data_entry';
  const canManageVisibility =
    (!editingId && isDataEntry) ||
    (editingId && (isAdmin || isDataEntry || companies.find((c: Company) => c.id === editingId)?.owner_id === user?.id));
  const sizeOptions = ['large', 'medium', 'small'];
  const activeFilterCount = [filters.search.trim() !== '', filters.fromDate !== '', filters.toDate !== ''].filter(Boolean).length;

  const fetchCompanyViewers = async (companyId: string) => {
    if (!isSupabaseConfigured) return;
    try {
      const { data, error } = await supabase
        .from('company_viewer')
        .select('user_id')
        .eq('company_id', companyId);

      if (error) {
        console.error('Error fetching company viewers:', error);
        return;
      }

      setSelectedUserIds(data?.map((v) => v.user_id) || []);
    } catch (err) {
      console.error('Error fetching company viewers:', err);
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setSelectedUserIds([]);
    setForm({
      name: '',
      industry: '',
      size_label: '',
      country: '',
      website: '',
      phone: '',
      email: '',
      city: '',
      address: '',
      status: 'prospect',
      source: '',
      latitude: null,
      longitude: null,
    });
    setModalVisible(true);
  };

  const openEdit = async (company: Company) => {
    setEditingId(company.id);
    setForm({
      name: company.name,
      industry: company.industry || '',
      size_label: company.size_label || '',
      country: company.country || '',
      website: company.website || '',
      phone: company.phone || '',
      email: company.email || '',
      city: company.city || '',
      address: company.address || '',
      status: company.status || 'prospect',
      source: company.source || '',
      latitude: company.latitude,
      longitude: company.longitude,
    });
    await fetchCompanyViewers(company.id);
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      Alert.alert(t('common.error') || 'Error', t('companies.nameRequired') || 'Company name is required');
      return;
    }

    try {
      let latitude: number | null = form.latitude;
      let longitude: number | null = form.longitude;

      if (!latitude || !longitude) {
        if (form.address?.trim()) {
          try {
            const geocodeResult = await geocodeAddress(
              form.address.trim(),
              form.city?.trim() || undefined,
              form.country?.trim() || undefined
            );

            if (geocodeResult) {
              latitude = geocodeResult.latitude;
              longitude = geocodeResult.longitude;
            }
          } catch (geocodeError) {
            console.error('Geocoding error:', geocodeError);
          }
        }
      }

      const companyData = {
        name: form.name.trim(),
        industry: form.industry?.trim() || null,
        size_label: form.size_label?.trim() || null,
        country: form.country?.trim() || null,
        website: form.website?.trim() || null,
        phone: form.phone?.trim() || null,
        email: form.email?.trim() || null,
        city: form.city?.trim() || null,
        address: form.address?.trim() || null,
        latitude,
        longitude,
        status: form.status || 'prospect',
        source: form.source?.trim() || null,
      };

      let companyId: string | null = null;

      if (editingId) {
        const result = await updateCompanyMutation.mutateAsync({ id: editingId, updates: companyData });
        companyId = editingId;
      } else {
        const createData = {
          ...companyData,
          owner_id: user?.id || null,
        };
        const data = await createCompanyMutation.mutateAsync(createData);
        companyId = data?.id || null;
      }

      if (companyId && isSupabaseConfigured) {
        try {
          const { error: rpcError } = await supabase.rpc('set_company_viewers', {
            p_company_id: companyId,
            p_user_ids: selectedUserIds,
          });

          if (rpcError) {
            console.error('Error setting company viewers:', rpcError);
            showError('Company saved but failed to update visibility settings');
          }
        } catch (rpcErr) {
          console.error('Error calling set_company_viewers:', rpcErr);
        }
      }

      setModalVisible(false);
      setSelectedUserIds([]);
      setForm({ name: '', industry: '', size_label: '', country: '', website: '', phone: '', email: '', city: '', address: '', status: 'prospect', source: '', latitude: null, longitude: null });
    } catch (error: any) {
      console.error('Unexpected error in handleSave:', error);
      showError(error?.message || 'An unexpected error occurred');
    }
  };

  const handleDelete = (company: Company) => {
    if (!isAdmin) {
      showError(t('common.notAuthorized') || 'Only administrators can delete items');
      return;
    }

    confirmDeleteWithUndo({
      confirmTitle: t('common.delete') || 'Delete',
      confirmMessage:
        t('companies.deleteConfirm') ||
        `Are you sure you want to delete ${company.name}?`,
      cancelLabel: t('common.cancel') || 'Cancel',
      confirmLabel: t('common.delete') || 'Delete',
      successMessage: t('companies.deleted') || 'Company deleted',
      undoSuccessMessage: t('companies.restored') || 'Company restored',
      deleteAction: async () => {
        await deleteCompanyMutation.mutateAsync(company.id);
        return { error: null };
      },
      restoreAction: async () => {
        await createCompanyMutation.mutateAsync({
          name: company.name,
          industry: company.industry,
          size_label: company.size_label,
          country: company.country,
          website: company.website,
          phone: company.phone,
          email: company.email,
          city: company.city,
          address: company.address,
          status: company.status,
          source: company.source,
          latitude: company.latitude,
          longitude: company.longitude,
          owner_id: company.owner_id || user?.id || null,
        });
        return { error: null };
      },
    });
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  };

  const handleApplyFilter = (newFilters: TableFilterState) => {
    setFilters(newFilters);
  };

  const handleClearFilter = () => {
    const cleared = { search: '', fromDate: '', toDate: '' };
    setFilters(cleared);
  };

  return (
    <ScreenShell>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={[styles.headerTitleRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={styles.headerIconWrapper}>
              <LinearGradient
                colors={[ACCENT.teal, ACCENT.tealDark]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.headerIconGradient}
              >
                <Ionicons name="business" size={20} color="#ffffff" />
              </LinearGradient>
              <LinearGradient
                colors={[ACCENT.teal, ACCENT.tealDark]}
                style={styles.headerIconGlow}
              />
            </View>
            <View style={styles.headerTitleContainer}>
              <Text style={[styles.title, { color: colors.textPrimary }, startTextAlign]}>
                {t('companies.title')}
              </Text>
              <View style={[styles.headerSubtitle, isRTL && { flexDirection: 'row-reverse' }]}>
                <View style={[styles.onlineDot, { backgroundColor: ACCENT.emerald }]} />
                <Text style={[styles.count, { color: colors.textMuted }]}>
                  {t('companies.countLabel', { count: totalCount ?? companies.length })}
                </Text>
              </View>
            </View>
          </View>

          <View style={[styles.headerActions, isRTL && { flexDirection: 'row-reverse' }]}>
            {shouldUseMobileFilter && (
              <TouchableOpacity
                style={[styles.filterButton, { borderColor: colors.cardBorder, backgroundColor: colors.cardBg }]}
                onPress={() => setFilterModalVisible(true)}
              >
                <Ionicons name="funnel-outline" size={18} color={colors.textPrimary} />
                {activeFilterCount > 0 && (
                  <LinearGradient
                    colors={[ACCENT.teal, ACCENT.tealDark]}
                    style={styles.filterBadge}
                  >
                    <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
                  </LinearGradient>
                )}
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.addButton} onPress={openAdd} activeOpacity={0.85}>
              <LinearGradient
                colors={[ACCENT.teal, ACCENT.tealDark]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.addButtonGradient}
              >
                <View style={styles.addButtonIcon}>
                  <Ionicons name="add" size={16} color="#ffffff" />
                </View>
                <Text style={styles.addButtonText}>{t('companies.add')}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Filter */}
      {shouldUseMobileFilter ? (
        <FilterModal
          visible={filterModalVisible}
          onClose={() => setFilterModalVisible(false)}
          onApply={handleApplyFilter}
          onReset={handleClearFilter}
          initialFilters={filters}
        />
      ) : (
        <TableFilter
          onApply={handleApplyFilter}
          onClear={handleClearFilter}
          initialFilters={filters}
        />
      )}

      {/* Desktop Table Header */}
      {!isSmallScreen && (
        <View style={[styles.tableHeader, { backgroundColor: `${colors.textPrimary}05` }, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.colHeader, { flex: 2, color: colors.textMuted }, startTextAlign]}>
            {t('companies.table.name')}
          </Text>
          <Text style={[styles.colHeader, { flex: 1, color: colors.textMuted }, startTextAlign]}>
            {t('companies.table.createdAt') || 'Created'}
          </Text>
          <Text style={[styles.colHeader, { flex: 1, color: colors.textMuted }, startTextAlign]}>
            {t('companies.table.updatedAt') || 'Updated'}
          </Text>
          <Text style={[styles.colHeader, { flex: 1, color: colors.textMuted }, endTextAlign]}>
            {t('companies.table.size')}
          </Text>
        </View>
      )}

      {/* List */}
      <FlatList
        data={companies}
        keyExtractor={(item) => item.id}
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.listContent,
          companies.length === 0 && !loading && styles.emptyScrollContent,
        ]}
        alwaysBounceVertical
        overScrollMode="always"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        onEndReached={() => {
          if (hasMore && !loadingMore && !loading) {
            fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          loading ? (
            <View style={styles.skeletonContainer}>
              {[...Array(4)].map((_, i) => (
                <FadeInUp key={i} delay={i * 80}>
                  <SkeletonCard colors={colors} />
                </FadeInUp>
              ))}
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <View style={[styles.emptyStateCard, { backgroundColor: colors.cardBg, borderColor: `${ACCENT.teal}20` }]}>
                <View style={styles.emptyDecoration}>
                  <View style={[styles.emptyDecoCircle1, { backgroundColor: `${ACCENT.teal}08` }]} />
                  <View style={[styles.emptyDecoCircle2, { backgroundColor: `${ACCENT.violet}06` }]} />
                </View>

                <View style={styles.emptyIconWrapper}>
                  <LinearGradient
                    colors={[`${ACCENT.teal}20`, `${ACCENT.violet}15`]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.emptyIconGradient}
                  >
                    <Ionicons name="business-outline" size={40} color={ACCENT.teal} />
                  </LinearGradient>
                  <View style={[styles.emptyIconRing, { borderColor: `${ACCENT.teal}30` }]} />
                </View>

                <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                  {t('companies.noCompaniesTitle') || 'No Companies Yet'}
                </Text>
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                  {t('companies.noCompaniesDescription') || 'Start adding companies to manage\nyour business relationships'}
                </Text>

                <TouchableOpacity style={styles.emptyStateButton} onPress={openAdd} activeOpacity={0.9}>
                  <LinearGradient
                    colors={[ACCENT.teal, ACCENT.tealDark]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.emptyStateButtonGradient}
                  >
                    <Ionicons name="add-circle" size={20} color="#ffffff" />
                    <Text style={styles.emptyStateButtonText}>
                      {t('companies.addFirst') || 'Add Your First Company'}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>

                <View style={styles.emptyHints}>
                  <View style={styles.emptyHintItem}>
                    <Ionicons name="location" size={14} color={ACCENT.amber} />
                    <Text style={[styles.emptyHintText, { color: colors.textMuted }]}>Location mapping</Text>
                  </View>
                  <View style={styles.emptyHintItem}>
                    <Ionicons name="people" size={14} color={ACCENT.emerald} />
                    <Text style={[styles.emptyHintText, { color: colors.textMuted }]}>Contact linking</Text>
                  </View>
                </View>
              </View>
            </View>
          )
        }
        ListFooterComponent={
          loadingMore ? (
            <View style={styles.footerLoader}>
              <ActivityIndicator size="small" color={ACCENT.teal} />
            </View>
          ) : null
        }
        renderItem={({ item: c, index }) => {
          const sizeConfig = getSizeConfig(c.size_label);
          return (
            <FadeInUp delay={30 * Math.min(index, 8)}>
              <Pressable
                style={({ pressed }) => [
                  styles.card,
                  isSmallScreen && styles.mobileCard,
                  !isSmallScreen && isRTL && { flexDirection: 'row-reverse' },
                  {
                    backgroundColor: colors.cardBg,
                    borderColor: `${colors.textPrimary}08`,
                    transform: [{ scale: pressed ? 0.985 : 1 }],
                  },
                ]}
                onPress={() => openEdit(c)}
              >
                {isSmallScreen ? (
                  // Mobile Card Layout
                  <>
                    <View style={[styles.mobileCardAccent, { backgroundColor: ACCENT.teal }]} />
                    <View style={styles.mobileCardContent}>
                      <View style={styles.mobileCardRow}>
                        <LinearGradient
                          colors={[`${ACCENT.teal}30`, `${ACCENT.violet}20`]}
                          style={styles.mobileAvatar}
                        >
                          <Text style={[styles.mobileAvatarText, { color: ACCENT.teal }]}>
                            {getInitial(c.name)}
                          </Text>
                        </LinearGradient>

                        <View style={styles.mobileInfo}>
                          <Text style={[styles.mobileName, { color: colors.textPrimary }]} numberOfLines={1}>
                            {c.name}
                          </Text>
                          <View style={styles.mobileSubtitleRow}>
                            <Ionicons name="location-outline" size={10} color={colors.textMuted} />
                            <Text style={[styles.mobileSubtitle, { color: colors.textMuted }]} numberOfLines={1}>
                              {c.country || c.city || '-'}
                            </Text>
                          </View>
                        </View>

                        <View style={[styles.sizeBadge, { backgroundColor: sizeConfig.bg }]}>
                          <Text style={[styles.sizeBadgeText, { color: sizeConfig.text }]}>
                            {sizeConfig.label}
                          </Text>
                        </View>
                      </View>

                      <View style={[styles.mobileMeta, { borderTopColor: `${colors.textPrimary}08` }]}>
                        <View style={styles.mobileMetaGroup}>
                          <Ionicons name="calendar-outline" size={12} color={ACCENT.teal} />
                          <Text style={[styles.mobileMetaText, { color: colors.textMuted }]}>
                            {formatDateDisplay(c.created_at)}
                          </Text>
                        </View>
                        <View style={[styles.mobileMetaDot, { backgroundColor: colors.textMuted }]} />
                        <View style={styles.mobileMetaGroup}>
                          <Ionicons name="sync-outline" size={12} color={ACCENT.violet} />
                          <Text style={[styles.mobileMetaText, { color: colors.textMuted }]}>
                            {formatDateDisplay(c.updated_at)}
                          </Text>
                        </View>
                      </View>

                      {isAdmin && (
                        <View style={styles.mobileActions}>
                          <TouchableOpacity
                            style={[styles.mobileBtn, { backgroundColor: `${ACCENT.rose}12` }]}
                            onPress={(e) => {
                              e.stopPropagation?.();
                              handleDelete(c);
                            }}
                            activeOpacity={0.7}
                          >
                            <Ionicons name="trash-outline" size={16} color={ACCENT.rose} />
                            <Text style={[styles.mobileBtnText, { color: ACCENT.rose }]}>Delete</Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  </>
                ) : (
                  // Desktop Table Row
                  <>
                    <View style={[styles.cardAccent, { backgroundColor: ACCENT.teal }]} />
                    <View style={[styles.desktopCompanyCell, isRTL && { flexDirection: 'row-reverse' }]}>
                      <LinearGradient
                        colors={[`${ACCENT.teal}20`, `${ACCENT.violet}12`]}
                        style={styles.desktopAvatar}
                      >
                        <Text style={[styles.desktopAvatarText, { color: ACCENT.teal }]}>
                          {getInitial(c.name)}
                        </Text>
                      </LinearGradient>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.name, { color: colors.textPrimary }, startTextAlign]} numberOfLines={1}>
                          {c.name}
                        </Text>
                        <Text style={[styles.meta, { color: colors.textMuted }, startTextAlign]}>
                          {c.country || '-'}
                        </Text>
                      </View>
                    </View>

                    <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                      <Text style={[styles.dateText, { color: colors.textSecondary }, startTextAlign]}>
                        {formatDateDisplay(c.created_at)}
                      </Text>
                    </View>
                    <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                      <Text style={[styles.dateText, { color: colors.textSecondary }, startTextAlign]}>
                        {formatDateDisplay(c.updated_at)}
                      </Text>
                    </View>
                    <View style={[styles.actionCell, { justifyContent: isRTL ? 'flex-start' : 'flex-end' }]}>
                      <View style={[styles.sizeBadge, { backgroundColor: sizeConfig.bg }]}>
                        <Text style={[styles.sizeBadgeText, { color: sizeConfig.text }]}>
                          {sizeConfig.label}
                        </Text>
                      </View>
                      {isAdmin && (
                        <TouchableOpacity
                          onPress={() => handleDelete(c)}
                          style={[styles.iconButton, { backgroundColor: `${ACCENT.rose}10` }]}
                        >
                          <Ionicons name="trash-outline" size={16} color={ACCENT.rose} />
                        </TouchableOpacity>
                      )}
                    </View>
                  </>
                )}
              </Pressable>
            </FadeInUp>
          );
        }}
      />

      {/* Add/Edit Modal */}
      <Modal
        transparent
        visible={modalVisible}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: isDark ? 'rgba(0,0,0,0.85)' : 'rgba(0,0,0,0.5)' }]}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                {editingId ? t('companies.modal.editTitle') : t('companies.modal.addTitle')}
              </Text>
              <TouchableOpacity
                style={[styles.modalCloseButton, { backgroundColor: `${colors.textPrimary}10` }]}
                onPress={() => setModalVisible(false)}
              >
                <Ionicons name="close" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScrollView} showsVerticalScrollIndicator={false}>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('companies.modal.name')}
                </Text>
                <TextInput
                  style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                  placeholder={t('companies.modal.namePlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  value={form.name}
                  onChangeText={(text) => setForm((f) => ({ ...f, name: text }))}
                />
              </View>

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('companies.modal.size')}
                </Text>
                <View style={[styles.segmentedGroup, { borderColor: colors.cardBorder }]}>
                  {sizeOptions.map((option, idx) => {
                    const isSelected = form.size_label === option;
                    return (
                      <TouchableOpacity
                        key={option}
                        style={[
                          styles.segmentedOption,
                          idx === 0 && styles.segmentedOptionFirst,
                          idx === sizeOptions.length - 1 && styles.segmentedOptionLast,
                          { backgroundColor: isSelected ? ACCENT.teal : colors.cardBg, borderColor: colors.cardBorder },
                        ]}
                        onPress={() => setForm((f) => ({ ...f, size_label: option }))}
                      >
                        <Text style={[styles.segmentedOptionText, { color: isSelected ? '#fff' : colors.textPrimary }]}>
                          {option.charAt(0).toUpperCase() + option.slice(1)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('companies.modal.country')}
                </Text>
                <TextInput
                  style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                  placeholder={t('companies.modal.countryPlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  value={form.country}
                  onChangeText={(text) => setForm((f) => ({ ...f, country: text }))}
                />
              </View>

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('companies.modal.city') || 'City'}
                </Text>
                <TextInput
                  style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                  placeholder={t('companies.modal.cityPlaceholder') || 'City'}
                  placeholderTextColor={colors.textMuted}
                  value={form.city}
                  onChangeText={(text) => setForm((f) => ({ ...f, city: text }))}
                />
              </View>

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('companies.modal.address') || 'Address'}
                </Text>
                <TextInput
                  style={[styles.modalInput, styles.textArea, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                  placeholder={t('companies.modal.addressPlaceholder') || 'Address'}
                  placeholderTextColor={colors.textMuted}
                  value={form.address}
                  onChangeText={(text) => setForm((f) => ({ ...f, address: text }))}
                  multiline
                  numberOfLines={3}
                />
              </View>

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('companies.modal.location') || 'Location on Map'}
                </Text>
                <Text style={[styles.modalHint, { color: colors.textMuted }]}>
                  {t('companies.modal.locationHint') || 'Click on the map to select company location'}
                </Text>
                <LocationPickerMap
                  height={200}
                  latitude={form.latitude}
                  longitude={form.longitude}
                  onLocationSelect={async (lat, lng) => {
                    setForm((f) => ({ ...f, latitude: lat, longitude: lng }));
                    try {
                      const address = await reverseGeocode(lat, lng);
                      if (address && !form.address?.trim()) {
                        setForm((f) => ({ ...f, address: address }));
                      }
                    } catch (error) {
                      console.error('Reverse geocoding error:', error);
                    }
                  }}
                />
                {(form.latitude && form.longitude) && (
                  <Text style={[styles.locationInfo, { color: ACCENT.emerald }]}>
                    ✓ Location selected: {form.latitude.toFixed(6)}, {form.longitude.toFixed(6)}
                  </Text>
                )}
              </View>

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('companies.modal.website') || 'Website'}
                </Text>
                <TextInput
                  style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                  placeholder={t('companies.modal.websitePlaceholder') || 'https://example.com'}
                  placeholderTextColor={colors.textMuted}
                  value={form.website}
                  onChangeText={(text) => setForm((f) => ({ ...f, website: text }))}
                  keyboardType="url"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('companies.modal.phone') || 'Phone'}
                </Text>
                <TextInput
                  style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                  placeholder={t('companies.modal.phonePlaceholder') || 'Phone'}
                  placeholderTextColor={colors.textMuted}
                  value={form.phone}
                  onChangeText={(text) => setForm((f) => ({ ...f, phone: text }))}
                  keyboardType="phone-pad"
                />
              </View>

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('companies.modal.email') || 'Email'}
                </Text>
                <TextInput
                  style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                  placeholder={t('companies.modal.emailPlaceholder') || 'Email'}
                  placeholderTextColor={colors.textMuted}
                  value={form.email}
                  onChangeText={(text) => setForm((f) => ({ ...f, email: text }))}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('companies.modal.status') || 'Status'}
                </Text>
                <TextInput
                  style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                  placeholder={t('companies.modal.statusPlaceholder') || 'prospect, customer, etc.'}
                  placeholderTextColor={colors.textMuted}
                  value={form.status}
                  onChangeText={(text) => setForm((f) => ({ ...f, status: text }))}
                />
              </View>

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('companies.modal.source') || 'Source'}
                </Text>
                <TextInput
                  style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                  placeholder={t('companies.modal.sourcePlaceholder') || 'Source'}
                  placeholderTextColor={colors.textMuted}
                  value={form.source}
                  onChangeText={(text) => setForm((f) => ({ ...f, source: text }))}
                />
              </View>

              {canManageVisibility && (
                <View style={styles.modalField}>
                  <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                    {t('companies.modal.visibleTo') || 'Visible to Users'}
                  </Text>
                  <TouchableOpacity
                    style={[styles.modalInput, styles.dropdownButton, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                    onPress={() => setUserSelectModalVisible(true)}
                  >
                    <Text style={[styles.dropdownText, { color: selectedUserIds.length > 0 ? colors.textPrimary : colors.textMuted }]}>
                      {selectedUserIds.length > 0
                        ? `${selectedUserIds.length} ${t('common.usersSelected') || 'users selected'}`
                        : (t('companies.modal.selectUsers') || 'Select users who can view this company')}
                    </Text>
                    <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonSecondary, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={[styles.modalButtonSecondaryText, { color: colors.textPrimary }]}>
                  {t('common.cancel')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, (isCreating || isUpdating) && { opacity: 0.6 }]}
                onPress={handleSave}
                disabled={isCreating || isUpdating}
                activeOpacity={0.85}
              >
                <LinearGradient
                  colors={[ACCENT.teal, ACCENT.tealDark]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.modalButtonPrimaryGradient}
                >
                  {(isCreating || isUpdating) ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={styles.modalButtonPrimaryText}>{t('common.save')}</Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <UserMultiSelectModal
        visible={userSelectModalVisible}
        onClose={() => setUserSelectModalVisible(false)}
        selectedUserIds={selectedUserIds}
        onConfirm={setSelectedUserIds}
        title={t('companies.modal.visibleTo') || 'Select Users'}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  // Header
  header: { marginBottom: 10, paddingHorizontal: 16 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerIconWrapper: { position: 'relative' },
  headerIconGradient: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  headerIconGlow: { position: 'absolute', top: 4, left: 4, right: 4, bottom: -4, borderRadius: 12, opacity: 0.25, zIndex: -1 },
  headerTitleContainer: { gap: 1 },
  headerSubtitle: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  onlineDot: { width: 5, height: 5, borderRadius: 3 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 20, fontWeight: '800', letterSpacing: -0.4 },
  count: { fontSize: 12, fontWeight: '500' },

  // Filter Button
  filterButton: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  filterBadge: { position: 'absolute', top: -4, right: -4, minWidth: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  filterBadgeText: { color: '#ffffff', fontSize: 9, fontWeight: '700' },

  // Add Button
  addButton: { borderRadius: 12, overflow: 'hidden', ...Platform.select({ ios: { shadowColor: '#14b8a6', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.25, shadowRadius: 6 }, android: { elevation: 3 } }) },
  addButtonGradient: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 12, paddingRight: 14, paddingVertical: 10 },
  addButtonIcon: { width: 22, height: 22, borderRadius: 7, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  addButtonText: { color: '#ffffff', fontSize: 13, fontWeight: '700' },

  // Table Header
  tableHeader: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 10, marginBottom: 8, borderRadius: 12 },
  colHeader: { fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },

  // List
  listContent: { paddingBottom: 24, paddingHorizontal: 16, gap: 10 },
  emptyScrollContent: { flexGrow: 1, justifyContent: 'center' },

  // Cards
  card: { flexDirection: 'row', alignItems: 'center', borderRadius: 18, paddingLeft: 0, paddingRight: 16, paddingVertical: 14, borderWidth: 1, overflow: 'hidden', ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 12 }, android: { elevation: 3 } }) },
  cardAccent: { width: 4, height: '70%', borderRadius: 2, marginRight: 12, marginLeft: 4 },

  // Mobile Card
  mobileCard: { flexDirection: 'column', padding: 0, borderRadius: 16, overflow: 'hidden' },
  mobileCardAccent: { height: 3, width: '100%' },
  mobileCardContent: { padding: 14, gap: 12 },
  mobileCardRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mobileAvatar: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  mobileAvatarText: { fontSize: 18, fontWeight: '800' },
  mobileInfo: { flex: 1, gap: 3 },
  mobileName: { fontSize: 15, fontWeight: '700', letterSpacing: -0.3 },
  mobileSubtitleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  mobileSubtitle: { fontSize: 12, fontWeight: '500' },
  mobileMeta: { flexDirection: 'row', alignItems: 'center', paddingTop: 10, borderTopWidth: 1, gap: 10 },
  mobileMetaGroup: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  mobileMetaDot: { width: 3, height: 3, borderRadius: 2, opacity: 0.4 },
  mobileMetaText: { fontSize: 12, fontWeight: '500' },
  mobileActions: { flexDirection: 'row', gap: 8 },
  mobileBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 10 },
  mobileBtnText: { fontSize: 13, fontWeight: '600' },

  // Desktop
  desktopCompanyCell: { flex: 2, flexDirection: 'row', alignItems: 'center', gap: 12 },
  desktopAvatar: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  desktopAvatarText: { fontSize: 16, fontWeight: '700' },
  actionCell: { flex: 1, alignItems: 'center', flexDirection: 'row', gap: 8 },
  iconButton: { padding: 8, borderRadius: 8 },

  // Typography
  name: { fontSize: 15, fontWeight: '700', letterSpacing: -0.2 },
  meta: { fontSize: 12, marginTop: 2 },
  dateText: { fontSize: 13, fontWeight: '500' },

  // Size Badge
  sizeBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  sizeBadgeText: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.3 },

  // Skeleton
  skeletonContainer: { paddingHorizontal: 0, gap: 12 },

  // Empty State
  emptyContainer: { flex: 1, paddingHorizontal: 20, justifyContent: 'center', alignItems: 'center' },
  emptyStateCard: { width: '100%', maxWidth: 360, padding: 32, borderRadius: 24, borderWidth: 1, alignItems: 'center', overflow: 'hidden' },
  emptyDecoration: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  emptyDecoCircle1: { position: 'absolute', width: 200, height: 200, borderRadius: 100, top: -60, right: -60 },
  emptyDecoCircle2: { position: 'absolute', width: 140, height: 140, borderRadius: 70, bottom: -40, left: -40 },
  emptyIconWrapper: { position: 'relative', marginBottom: 24 },
  emptyIconGradient: { width: 80, height: 80, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  emptyIconRing: { position: 'absolute', top: -8, left: -8, right: -8, bottom: -8, borderRadius: 32, borderWidth: 2, borderStyle: 'dashed' },
  emptyTitle: { fontSize: 20, fontWeight: '800', marginBottom: 8, textAlign: 'center', letterSpacing: -0.3 },
  emptyText: { fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: 24 },
  emptyStateButton: { borderRadius: 14, overflow: 'hidden', ...Platform.select({ ios: { shadowColor: '#14b8a6', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 }, android: { elevation: 4 } }) },
  emptyStateButtonGradient: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 24, paddingVertical: 14 },
  emptyStateButtonText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  emptyHints: { flexDirection: 'row', gap: 20, marginTop: 24 },
  emptyHintItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  emptyHintText: { fontSize: 12, fontWeight: '500' },

  // Footer
  footerLoader: { paddingVertical: 16, alignItems: 'center' },

  // Modal
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  modalCard: { width: '90%', maxWidth: 400, maxHeight: '85%', borderRadius: 24, padding: 20, borderWidth: 1 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  modalCloseButton: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  modalScrollView: { maxHeight: 400 },
  modalField: { marginBottom: 16 },
  modalLabel: { fontSize: 12, fontWeight: '600', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.3 },
  modalInput: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  modalHint: { fontSize: 11, marginTop: 2, marginBottom: 8 },
  locationInfo: { fontSize: 12, marginTop: 8, fontWeight: '600' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 20, gap: 10 },
  modalButton: { borderRadius: 12, overflow: 'hidden' },
  modalButtonSecondary: { borderWidth: 1, paddingHorizontal: 20, paddingVertical: 12 },
  modalButtonSecondaryText: { fontSize: 14, fontWeight: '600' },
  modalButtonPrimaryGradient: { paddingHorizontal: 20, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  modalButtonPrimaryText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },

  // Segmented Control
  segmentedGroup: { flexDirection: 'row', borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  segmentedOption: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 12, paddingHorizontal: 6, borderRightWidth: 1 },
  segmentedOptionFirst: { borderTopLeftRadius: 12, borderBottomLeftRadius: 12 },
  segmentedOptionLast: { borderTopRightRadius: 12, borderBottomRightRadius: 12, borderRightWidth: 0 },
  segmentedOptionText: { fontSize: 13, fontWeight: '600' },

  // Dropdown
  dropdownButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingRight: 10 },
  dropdownText: { flex: 1, fontSize: 13 },
});
