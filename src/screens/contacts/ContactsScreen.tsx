import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { View, Text, FlatList, ScrollView, Modal, TextInput, TouchableOpacity, Pressable, ActivityIndicator, Alert, TextStyle, RefreshControl, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ScreenShell from '../../components/ScreenShell';
import FadeInUp from '../../components/FadeInUp';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../state/ThemeContext';
import { useContactsQuery } from '../../queries/contacts/queries';
import { useCompaniesQuery } from '../../queries/companies/queries';
import { useCreateContact, useUpdateContact, useDeleteContact } from '../../queries/contacts/mutations';
import { useAuth } from '../../hooks/useAuth';
import { Contact, Company } from '../../types/database';
import { useToast } from '../../context/ToastContext';
import { useConfirmDeleteWithUndo } from '../../hooks/useConfirmDeleteWithUndo';
import TableFilter, { TableFilterState } from '../../components/TableFilter';
import FilterModal from '../../components/FilterModal';
import { formatDateDisplay } from '../../utils/dateHelpers';
import { useResponsive } from '../../utils/responsive';
import UserMultiSelectModal from '../../components/UserMultiSelectModal';
import { supabase, isSupabaseConfigured } from '../../utils/supabase';
import { ACCENT, getInitial } from '../../styles/designSystem';
import { PickerModal } from '../../components/PickerModal';
import { styles } from './styles';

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

type ContactRowProps = {
  contact: Contact;
  index: number;
  colors: { cardBg: string; textPrimary: string; textMuted: string; textSecondary: string };
  isSmallScreen: boolean;
  isRTL: boolean;
  isAdmin: boolean;
  getCompanyName: (companyId: string) => string;
  onEdit: (contact: Contact) => void;
  onDelete: (contact: Contact) => void;
  startTextAlign: TextStyle;
};

const ContactRow = React.memo(function ContactRow({
  contact: c,
  index,
  colors,
  isSmallScreen,
  isRTL,
  isAdmin,
  getCompanyName,
  onEdit,
  onDelete,
  startTextAlign,
}: ContactRowProps) {
  return (
    <FadeInUp delay={30 * Math.min(index, 8)}>
      <Pressable
        style={({ pressed }) => [
          styles.card,
          isSmallScreen && styles.mobileCard,
          !isSmallScreen && isRTL && { flexDirection: 'row-reverse' },
          { backgroundColor: colors.cardBg, borderColor: `${colors.textPrimary}08`, transform: [{ scale: pressed ? 0.985 : 1 }] },
        ]}
        onPress={() => onEdit(c)}
      >
        {isSmallScreen ? (
          <>
            <View style={[styles.mobileCardAccent, { backgroundColor: ACCENT.violet }]} />
            <View style={styles.mobileCardContent}>
              <View style={styles.mobileCardRow}>
                <LinearGradient colors={[`${ACCENT.violet}30`, `${ACCENT.teal}20`]} style={styles.mobileAvatar}>
                  <Text style={[styles.mobileAvatarText, { color: ACCENT.violet }]}>{getInitial(c.first_name)}</Text>
                </LinearGradient>
                <View style={styles.mobileInfo}>
                  <Text style={[styles.mobileName, { color: colors.textPrimary }]} numberOfLines={1}>{`${c.first_name} ${c.last_name || ''}`.trim()}</Text>
                  <View style={styles.mobileSubtitleRow}>
                    <Ionicons name="briefcase-outline" size={10} color={colors.textMuted} />
                    <Text style={[styles.mobileSubtitle, { color: colors.textMuted }]} numberOfLines={1}>{c.job_title || '-'}</Text>
                  </View>
                </View>
                <View style={[styles.roleBadge, { backgroundColor: c.is_decision_maker ? `${ACCENT.emerald}20` : `${ACCENT.slate}20` }]}>
                  <Text style={[styles.roleBadgeText, { color: c.is_decision_maker ? ACCENT.emerald : ACCENT.slate }]}>
                    {c.is_decision_maker ? 'Decision Maker' : 'Contact'}
                  </Text>
                </View>
              </View>
              <View style={[styles.companyRow, { backgroundColor: `${colors.textPrimary}04` }]}>
                <Ionicons name="business-outline" size={12} color={ACCENT.teal} />
                <Text style={[styles.companyText, { color: colors.textSecondary }]} numberOfLines={1}>{getCompanyName(c.company_id)}</Text>
              </View>
              <View style={[styles.mobileMeta, { borderTopColor: `${colors.textPrimary}08` }]}>
                <View style={styles.mobileMetaGroup}>
                  <Ionicons name="calendar-outline" size={12} color={ACCENT.violet} />
                  <Text style={[styles.mobileMetaText, { color: colors.textMuted }]}>{formatDateDisplay(c.created_at)}</Text>
                </View>
                <View style={[styles.mobileMetaDot, { backgroundColor: colors.textMuted }]} />
                <View style={styles.mobileMetaGroup}>
                  <Ionicons name="sync-outline" size={12} color={ACCENT.teal} />
                  <Text style={[styles.mobileMetaText, { color: colors.textMuted }]}>{formatDateDisplay(c.updated_at)}</Text>
                </View>
              </View>
              {isAdmin && (
                <View style={styles.mobileActions}>
                  <TouchableOpacity style={[styles.mobileBtn, { backgroundColor: `${ACCENT.rose}12` }]} onPress={(e) => { e.stopPropagation?.(); onDelete(c); }} activeOpacity={0.7}>
                    <Ionicons name="trash-outline" size={16} color={ACCENT.rose} />
                    <Text style={[styles.mobileBtnText, { color: ACCENT.rose }]}>Delete</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </>
        ) : (
          <>
            <View style={[styles.cardAccent, { backgroundColor: ACCENT.violet }]} />
            <View style={[styles.desktopCell, { flex: 2 }, isRTL && { flexDirection: 'row-reverse' }]}>
              <LinearGradient colors={[`${ACCENT.violet}20`, `${ACCENT.teal}12`]} style={styles.desktopAvatar}>
                <Text style={[styles.desktopAvatarText, { color: ACCENT.violet }]}>{getInitial(c.first_name)}</Text>
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: colors.textPrimary }, startTextAlign]} numberOfLines={1}>{`${c.first_name} ${c.last_name || ''}`.trim()}</Text>
                <Text style={[styles.meta, { color: colors.textMuted }, startTextAlign]}>{c.job_title || '-'}</Text>
              </View>
            </View>
            <View style={{ flex: 2, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
              <Text style={[styles.meta, { color: colors.textMuted }, startTextAlign]}>{getCompanyName(c.company_id)}</Text>
            </View>
            <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
              <Text style={[styles.dateText, { color: colors.textSecondary }, startTextAlign]}>{formatDateDisplay(c.created_at)}</Text>
            </View>
            <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
              <Text style={[styles.dateText, { color: colors.textSecondary }, startTextAlign]}>{formatDateDisplay(c.updated_at)}</Text>
            </View>
            <View style={[styles.actionCell, { justifyContent: isRTL ? 'flex-start' : 'flex-end' }]}>
              <View style={[styles.roleBadge, { backgroundColor: c.is_decision_maker ? `${ACCENT.emerald}20` : `${ACCENT.slate}20` }]}>
                <Text style={[styles.roleBadgeText, { color: c.is_decision_maker ? ACCENT.emerald : ACCENT.slate }]}>
                  {c.is_decision_maker ? 'DM' : 'Contact'}
                </Text>
              </View>
              {isAdmin && (
                <TouchableOpacity onPress={() => onDelete(c)} style={[styles.iconButton, { backgroundColor: `${ACCENT.rose}10` }]}>
                  <Ionicons name="trash-outline" size={16} color={ACCENT.rose} />
                </TouchableOpacity>
              )}
            </View>
          </>
        )}
      </Pressable>
    </FadeInUp>
  );
});

export default function ContactsScreen() {
  const [filters, setFilters] = useState<TableFilterState>({
    search: '',
    fromDate: '',
    toDate: '',
  });
  const {
    data: contactsData,
    isLoading: loading,
    isFetchingNextPage: loadingMore,
    hasNextPage: hasMore,
    fetchNextPage,
    refetch,
    error: contactsError
  } = useContactsQuery(filters);

  const contacts = contactsData?.pages.flatMap(page => page.data) ?? [];
  const totalCount = contactsData?.pages[0]?.count ?? null;

  const { data: companiesData } = useCompaniesQuery();
  const companies = companiesData?.pages.flatMap(page => page.data) ?? [];
  const companyById = useMemo(() => Object.fromEntries(companies.map((c: Company) => [c.id, c])), [companies]);

  const createContactMutation = useCreateContact();
  const updateContactMutation = useUpdateContact();
  const deleteContactMutation = useDeleteContact();

  const isCreating = createContactMutation.isPending;
  const isUpdating = updateContactMutation.isPending;
  const isDeleting = deleteContactMutation.isPending;
  const { user, appUser } = useAuth();

  const { showError } = useToast();
  const lastErrorMessageRef = useRef<string | null>(null);

  useEffect(() => {
    if (contactsError) {
      const msg = (contactsError as any)?.message as string | undefined;
      if (msg && msg !== lastErrorMessageRef.current) {
        lastErrorMessageRef.current = msg;
        showError(msg);
      }
    }
  }, [contactsError, showError]);
  const { confirmDeleteWithUndo } = useConfirmDeleteWithUndo();
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [companyPickerVisible, setCompanyPickerVisible] = useState(false);
  const [userSelectModalVisible, setUserSelectModalVisible] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [inheritFromCompany, setInheritFromCompany] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    company_id: '',
    job_title: '',
    email: '',
    phone: '',
    mobile: '',
    whatsapp: '',
    is_decision_maker: false,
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
  const editingContact = useMemo(
    () => (editingId ? contacts.find((c: Contact) => c.id === editingId) ?? null : null),
    [contacts, editingId]
  );
  const canManageVisibility =
    (!editingId && isDataEntry) ||
    (!!editingId && (isAdmin || isDataEntry || editingContact?.owner_id === user?.id));
  const activeFilterCount = [filters.search.trim() !== '', filters.fromDate !== '', filters.toDate !== ''].filter(Boolean).length;

  const fetchContactViewers = useCallback(async (contactId: string) => {
    if (!isSupabaseConfigured) return;
    try {
      const { data, error } = await supabase
        .from('contact_viewer')
        .select('user_id')
        .eq('contact_id', contactId);

      if (error) return;

      const hasOverride = (data?.length || 0) > 0;
      setInheritFromCompany(!hasOverride);
      setSelectedUserIds(data?.map((v) => v.user_id) || []);
    } catch {
      
    }
  }, []);

  const openAdd = useCallback(() => {
    setEditingId(null);
    setInheritFromCompany(true);
    setSelectedUserIds([]);
    setForm({ first_name: '', last_name: '', company_id: '', job_title: '', email: '', phone: '', mobile: '', whatsapp: '', is_decision_maker: false });
    setModalVisible(true);
  }, []);

  const openEdit = useCallback(async (contact: Contact) => {
    setEditingId(contact.id);
    setForm({
      first_name: contact.first_name,
      last_name: contact.last_name || '',
      company_id: contact.company_id,
      job_title: contact.job_title || '',
      email: contact.email || '',
      phone: contact.phone || '',
      mobile: contact.mobile || '',
      whatsapp: contact.whatsapp || '',
      is_decision_maker: contact.is_decision_maker || false,
    });
    await fetchContactViewers(contact.id);
    setModalVisible(true);
  }, [fetchContactViewers]);

  const getCompanyName = useCallback((companyId: string) => companyById[companyId]?.name ?? '', [companyById]);
  const getSelectedCompanyName = () => (form.company_id ? getCompanyName(form.company_id) : '');

  const handleSave = async () => {
    if (!form.first_name.trim()) {
      Alert.alert(t('common.error') || 'Error', t('contacts.nameRequired') || 'First name is required');
      return;
    }

    if (!form.company_id.trim()) {
      Alert.alert(t('common.error') || 'Error', t('contacts.companyRequired') || 'Company is required');
      return;
    }

    try {
      const contactData = {
        first_name: form.first_name,
        last_name: form.last_name || null,
        company_id: form.company_id,
        job_title: form.job_title || null,
        email: form.email || null,
        phone: form.phone || null,
        mobile: form.mobile || null,
        whatsapp: form.whatsapp || null,
        is_decision_maker: form.is_decision_maker,
      };

      let contactId: string | null = null;

      if (editingId) {
        const data = await updateContactMutation.mutateAsync({ id: editingId, updates: contactData });
        contactId = editingId;
      } else {
        const data = await createContactMutation.mutateAsync({
          ...contactData,
          owner_id: user?.id || null,
        });
        contactId = data?.id || null;
      }

      if (contactId && isSupabaseConfigured) {
        try {
          if (inheritFromCompany) {
            const { error: rpcError } = await supabase.rpc('clear_contact_viewers', {
              p_contact_id: contactId,
            });

            if (rpcError) {
              showError('Contact saved but failed to update visibility settings');
            }
          } else {
            const { error: rpcError } = await supabase.rpc('set_contact_viewers', {
              p_contact_id: contactId,
              p_user_ids: selectedUserIds,
            });

            if (rpcError) {
              showError('Contact saved but failed to update visibility settings');
            }
          }
        } catch {
          
        }
      }

      setModalVisible(false);
      setSelectedUserIds([]);
      setInheritFromCompany(true);
    } catch (error: any) {
      showError(error.message || 'An error occurred');
    }
  };

  const handleDelete = useCallback((contact: Contact) => {
    if (!isAdmin) {
      showError(t('common.notAuthorized') || 'Only administrators can delete items');
      return;
    }

    confirmDeleteWithUndo({
      confirmTitle: t('common.delete') || 'Delete',
      confirmMessage: t('contacts.deleteConfirm') || `Are you sure you want to delete ${contact.first_name}?`,
      cancelLabel: t('common.cancel') || 'Cancel',
      confirmLabel: t('common.delete') || 'Delete',
      successMessage: t('contacts.deleted') || 'Contact deleted',
      undoSuccessMessage: t('contacts.restored') || 'Contact restored',
      deleteAction: async () => {
        await deleteContactMutation.mutateAsync(contact.id);
        return { error: null };
      },
      restoreAction: async () => {
        await createContactMutation.mutateAsync({
          first_name: contact.first_name,
          last_name: contact.last_name,
          company_id: contact.company_id,
          job_title: contact.job_title,
          email: contact.email,
          phone: contact.phone,
          mobile: contact.mobile,
          whatsapp: contact.whatsapp,
          is_decision_maker: contact.is_decision_maker,
          owner_id: contact.owner_id || user?.id || null,
        });
        return { error: null };
      },
    });
  }, [isAdmin, confirmDeleteWithUndo, t, deleteContactMutation, createContactMutation, user?.id, showError]);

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

  const renderItem = useCallback(
    ({ item, index }: { item: Contact; index: number }) => (
      <ContactRow
        contact={item}
        index={index}
        colors={colors}
        isSmallScreen={isSmallScreen}
        isRTL={isRTL}
        isAdmin={isAdmin}
        getCompanyName={getCompanyName}
        onEdit={openEdit}
        onDelete={handleDelete}
        startTextAlign={startTextAlign}
      />
    ),
    [colors, isSmallScreen, isRTL, isAdmin, getCompanyName, openEdit, handleDelete, startTextAlign]
  );

  const companyPickerOptions = useMemo(
    () => companies.map((company: Company) => ({ value: company.id, label: company.name })),
    [companies]
  );
  const pickerColors = useMemo(
    () => ({
      textPrimary: colors.textPrimary,
      textMuted: colors.textMuted,
      cardBg: colors.cardBg,
      cardBorder: colors.cardBorder,
      primary: colors.primary,
      surface: colors.surface,
    }),
    [colors]
  );

  return (
    <ScreenShell>
      
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={[styles.headerTitleRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={styles.headerIconWrapper}>
              <LinearGradient
                colors={[ACCENT.violet, ACCENT.violetDark]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.headerIconGradient}
              >
                <Ionicons name="people" size={20} color="#ffffff" />
              </LinearGradient>
              <LinearGradient
                colors={[ACCENT.violet, ACCENT.violetDark]}
                style={styles.headerIconGlow}
              />
            </View>
            <View style={styles.headerTitleContainer}>
              <Text style={[styles.title, { color: colors.textPrimary }, startTextAlign]}>
                {t('contacts.title')}
              </Text>
              <View style={[styles.headerSubtitle, isRTL && { flexDirection: 'row-reverse' }]}>
                <View style={[styles.onlineDot, { backgroundColor: ACCENT.emerald }]} />
                <Text style={[styles.count, { color: colors.textMuted }]}>
                  {t('contacts.countLabel', { count: totalCount ?? contacts.length })}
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
                  <LinearGradient colors={[ACCENT.violet, ACCENT.violetDark]} style={styles.filterBadge}>
                    <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
                  </LinearGradient>
                )}
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.addButton} onPress={openAdd} activeOpacity={0.85}>
              <LinearGradient
                colors={[ACCENT.violet, ACCENT.violetDark]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.addButtonGradient}
              >
                <View style={styles.addButtonIcon}>
                  <Ionicons name="add" size={16} color="#ffffff" />
                </View>
                <Text style={styles.addButtonText}>{t('contacts.add')}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {shouldUseMobileFilter ? (
        <FilterModal
          visible={filterModalVisible}
          onClose={() => setFilterModalVisible(false)}
          onApply={handleApplyFilter}
          onReset={handleClearFilter}
          initialFilters={filters}
        />
      ) : (
        <TableFilter onApply={handleApplyFilter} onClear={handleClearFilter} initialFilters={filters} />
      )}

      {!isSmallScreen && (
        <View style={[styles.tableHeader, { backgroundColor: `${colors.textPrimary}05` }, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.colHeader, { flex: 2, color: colors.textMuted }, startTextAlign]}>{t('contacts.table.name')}</Text>
          <Text style={[styles.colHeader, { flex: 2, color: colors.textMuted }, startTextAlign]}>{t('contacts.table.company')}</Text>
          <Text style={[styles.colHeader, { flex: 1, color: colors.textMuted }, startTextAlign]}>{t('contacts.table.createdAt') || 'Created'}</Text>
          <Text style={[styles.colHeader, { flex: 1, color: colors.textMuted }, startTextAlign]}>{t('contacts.table.updatedAt') || 'Updated'}</Text>
          <Text style={[styles.colHeader, { flex: 1, color: colors.textMuted }, endTextAlign]}>{t('contacts.table.role')}</Text>
        </View>
      )}

      <FlatList
        data={contacts}
        keyExtractor={(item) => item.id}
        style={{ flex: 1 }}
        contentContainerStyle={[styles.listContent, contacts.length === 0 && !loading && styles.emptyScrollContent]}
        alwaysBounceVertical
        overScrollMode="always"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} colors={[colors.primary]} />}
        onEndReached={() => { if (hasMore && !loadingMore && !loading) fetchNextPage(); }}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          loading ? (
            <View style={styles.skeletonContainer}>
              {[...Array(4)].map((_, i) => (
                <FadeInUp key={i} delay={i * 80}><SkeletonCard colors={colors} /></FadeInUp>
              ))}
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <View style={[styles.emptyStateCard, { backgroundColor: colors.cardBg, borderColor: `${ACCENT.violet}20` }]}>
                <View style={styles.emptyDecoration}>
                  <View style={[styles.emptyDecoCircle1, { backgroundColor: `${ACCENT.violet}08` }]} />
                  <View style={[styles.emptyDecoCircle2, { backgroundColor: `${ACCENT.teal}06` }]} />
                </View>
                <View style={styles.emptyIconWrapper}>
                  <LinearGradient colors={[`${ACCENT.violet}20`, `${ACCENT.teal}15`]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.emptyIconGradient}>
                    <Ionicons name="people-outline" size={40} color={ACCENT.violet} />
                  </LinearGradient>
                  <View style={[styles.emptyIconRing, { borderColor: `${ACCENT.violet}30` }]} />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>{t('contacts.noContactsTitle') || 'No Contacts Yet'}</Text>
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>{t('contacts.noContactsDescription') || 'Start adding contacts to manage\nyour business relationships'}</Text>
                <TouchableOpacity style={styles.emptyStateButton} onPress={openAdd} activeOpacity={0.9}>
                  <LinearGradient colors={[ACCENT.violet, ACCENT.violetDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.emptyStateButtonGradient}>
                    <Ionicons name="add-circle" size={20} color="#ffffff" />
                    <Text style={styles.emptyStateButtonText}>{t('contacts.addFirst') || 'Add Your First Contact'}</Text>
                  </LinearGradient>
                </TouchableOpacity>
                <View style={styles.emptyHints}>
                  <View style={styles.emptyHintItem}>
                    <Ionicons name="business" size={14} color={ACCENT.teal} />
                    <Text style={[styles.emptyHintText, { color: colors.textMuted }]}>Link to companies</Text>
                  </View>
                  <View style={styles.emptyHintItem}>
                    <Ionicons name="call" size={14} color={ACCENT.emerald} />
                    <Text style={[styles.emptyHintText, { color: colors.textMuted }]}>Quick dial</Text>
                  </View>
                </View>
              </View>
            </View>
          )
        }
        ListFooterComponent={loadingMore ? <View style={styles.footerLoader}><ActivityIndicator size="small" color={ACCENT.violet} /></View> : null}
        renderItem={renderItem}
      />

      <Modal transparent visible={modalVisible} animationType="fade" onRequestClose={() => setModalVisible(false)}>
        <View style={[styles.modalBackdrop, { backgroundColor: isDark ? 'rgba(0,0,0,0.85)' : 'rgba(0,0,0,0.5)' }]}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>{editingId ? t('contacts.modal.editTitle') : t('contacts.modal.addTitle')}</Text>
              <TouchableOpacity style={[styles.modalCloseButton, { backgroundColor: `${colors.textPrimary}10` }]} onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScrollView} showsVerticalScrollIndicator={false}>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('contacts.modal.firstName') || 'First Name'}</Text>
                <TextInput style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} placeholder={t('contacts.modal.firstNamePlaceholder') || 'First name'} placeholderTextColor={colors.textMuted} value={form.first_name} onChangeText={(text) => setForm((f) => ({ ...f, first_name: text }))} />
              </View>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('contacts.modal.lastName') || 'Last Name'}</Text>
                <TextInput style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} placeholder={t('contacts.modal.lastNamePlaceholder') || 'Last name'} placeholderTextColor={colors.textMuted} value={form.last_name} onChangeText={(text) => setForm((f) => ({ ...f, last_name: text }))} />
              </View>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('contacts.modal.company')}</Text>
                <TouchableOpacity style={[styles.modalInput, styles.dropdownButton, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} onPress={() => setCompanyPickerVisible(true)}>
                  <Text style={[styles.dropdownText, { color: form.company_id ? colors.textPrimary : colors.textMuted }]}>{form.company_id ? getSelectedCompanyName() : (t('contacts.modal.companyPlaceholder') || 'Select Company')}</Text>
                  <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('contacts.modal.jobTitle')}</Text>
                <TextInput style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} placeholder={t('contacts.modal.jobTitlePlaceholder')} placeholderTextColor={colors.textMuted} value={form.job_title} onChangeText={(text) => setForm((f) => ({ ...f, job_title: text }))} />
              </View>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('contacts.modal.email') || 'Email'}</Text>
                <TextInput style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} placeholder={t('contacts.modal.emailPlaceholder') || 'Email'} placeholderTextColor={colors.textMuted} value={form.email} onChangeText={(text) => setForm((f) => ({ ...f, email: text }))} keyboardType="email-address" autoCapitalize="none" />
              </View>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('contacts.modal.phone') || 'Phone'}</Text>
                <TextInput style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} placeholder={t('contacts.modal.phonePlaceholder') || 'Phone'} placeholderTextColor={colors.textMuted} value={form.phone} onChangeText={(text) => setForm((f) => ({ ...f, phone: text }))} keyboardType="phone-pad" />
              </View>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('contacts.modal.mobile') || 'Mobile'}</Text>
                <TextInput style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} placeholder={t('contacts.modal.mobilePlaceholder') || 'Mobile'} placeholderTextColor={colors.textMuted} value={form.mobile} onChangeText={(text) => setForm((f) => ({ ...f, mobile: text }))} keyboardType="phone-pad" />
              </View>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('contacts.modal.whatsapp') || 'WhatsApp'}</Text>
                <TextInput style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} placeholder={t('contacts.modal.whatsappPlaceholder') || 'WhatsApp'} placeholderTextColor={colors.textMuted} value={form.whatsapp} onChangeText={(text) => setForm((f) => ({ ...f, whatsapp: text }))} keyboardType="phone-pad" />
              </View>

              {canManageVisibility && (
                <View style={styles.modalField}>
                  <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('contacts.modal.visibility') || 'Visibility'}</Text>
                  <TouchableOpacity style={[styles.checkboxContainer, { borderColor: colors.cardBorder, backgroundColor: colors.cardBg }]} onPress={() => setInheritFromCompany(!inheritFromCompany)}>
                    <View style={[styles.checkbox, { borderColor: colors.cardBorder }, inheritFromCompany && { backgroundColor: ACCENT.violet, borderColor: ACCENT.violet }]}>
                      {inheritFromCompany && <Ionicons name="checkmark" size={14} color="#ffffff" />}
                    </View>
                    <Text style={[styles.checkboxLabel, { color: colors.textPrimary }]}>{t('contacts.modal.inheritCompanyVisibility') || 'Inherit visibility from company'}</Text>
                  </TouchableOpacity>
                  {!inheritFromCompany && (
                    <View style={[styles.modalField, { marginTop: 12 }]}>
                      <TouchableOpacity style={[styles.modalInput, styles.dropdownButton, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} onPress={() => setUserSelectModalVisible(true)}>
                        <Text style={[styles.dropdownText, { color: selectedUserIds.length > 0 ? colors.textPrimary : colors.textMuted }]}>{selectedUserIds.length > 0 ? `${selectedUserIds.length} ${t('common.usersSelected') || 'users selected'}` : (t('contacts.modal.selectUsers') || 'Select users who can view this contact')}</Text>
                        <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}

              <View style={styles.modalField}>
                <TouchableOpacity style={[styles.checkboxContainer, { borderColor: colors.cardBorder, backgroundColor: colors.cardBg }]} onPress={() => setForm((f) => ({ ...f, is_decision_maker: !f.is_decision_maker }))}>
                  <View style={[styles.checkbox, { borderColor: colors.cardBorder }, form.is_decision_maker && { backgroundColor: ACCENT.emerald, borderColor: ACCENT.emerald }]}>
                    {form.is_decision_maker && <Ionicons name="checkmark" size={14} color="#ffffff" />}
                  </View>
                  <Text style={[styles.checkboxLabel, { color: colors.textPrimary }]}>{t('contacts.modal.isDecisionMaker') || 'Is Decision Maker'}</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.modalButton, styles.modalButtonSecondary, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} onPress={() => setModalVisible(false)}>
                <Text style={[styles.modalButtonSecondaryText, { color: colors.textPrimary }]}>{t('common.cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, (isCreating || isUpdating) && { opacity: 0.6 }]} onPress={handleSave} disabled={isCreating || isUpdating} activeOpacity={0.85}>
                <LinearGradient colors={[ACCENT.violet, ACCENT.violetDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.modalButtonPrimaryGradient}>
                  {(isCreating || isUpdating) ? <ActivityIndicator size="small" color="#ffffff" /> : <Text style={styles.modalButtonPrimaryText}>{t('common.save')}</Text>}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <PickerModal<string>
        visible={companyPickerVisible}
        onClose={() => setCompanyPickerVisible(false)}
        title={t('contacts.modal.company') || 'Select Company'}
        options={companyPickerOptions}
        selectedValue={form.company_id || null}
        onSelect={(id) => {
          setForm((f) => ({ ...f, company_id: id }));
          setCompanyPickerVisible(false);
        }}
        emptyMessage={t('companies.noCompanies') || 'No companies available'}
        colors={pickerColors}
      />

      <UserMultiSelectModal visible={userSelectModalVisible} onClose={() => setUserSelectModalVisible(false)} selectedUserIds={selectedUserIds} onConfirm={setSelectedUserIds} title={t('contacts.modal.visibleTo') || 'Select Users'} />
    </ScreenShell>
  );
}
