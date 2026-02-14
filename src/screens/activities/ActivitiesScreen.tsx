import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, FlatList, ScrollView, Modal, TextInput, TouchableOpacity, Pressable, ActivityIndicator, Alert, TextStyle, RefreshControl, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ScreenShell from '../../components/ScreenShell';
import FadeInUp from '../../components/FadeInUp';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../state/ThemeContext';
import { useActivitiesQuery, useActivityTypesQuery } from '../../queries/activities/queries';
import { useCreateActivity, useUpdateActivity, useDeleteActivity } from '../../queries/activities/mutations';
import { useCompaniesQuery } from '../../queries/companies/queries';
import { useContactsQuery } from '../../queries/contacts/queries';
import { useAuth } from '../../hooks/useAuth';
import { Activity, Company, Contact } from '../../types/database';
import { useConfirmDeleteWithUndo } from '../../hooks/useConfirmDeleteWithUndo';
import DatePickerField from '../../components/DatePickerField';
import { ACCENT } from '../../styles/designSystem';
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
          <View style={[{ width: '50%', height: 10, borderRadius: 5, backgroundColor: colors.cardBorder, marginTop: 6 }]} />
        </View>
      </View>
    </View>
  </View>
);

const getStatusConfig = (status: string) => {
  const configs: Record<string, { bg: string; text: string; icon: string }> = {
    planned: { bg: `${ACCENT.sky}20`, text: ACCENT.sky, icon: 'time-outline' },
    completed: { bg: `${ACCENT.emerald}20`, text: ACCENT.emerald, icon: 'checkmark-circle' },
    cancelled: { bg: `${ACCENT.rose}20`, text: ACCENT.rose, icon: 'close-circle' },
  };
  return configs[status] || configs.planned;
};

type ActivityRowProps = {
  activity: Activity;
  index: number;
  colors: { cardBg: string; textPrimary: string; textMuted: string; textSecondary: string };
  isAdmin: boolean;
  getCompanyName: (id: string) => string;
  getActivityTypeName: (id: number) => string;
  onEdit: (activity: Activity) => void;
  onDelete: (activity: Activity) => void;
};

const ActivityRow = React.memo(function ActivityRow({
  activity: a,
  index,
  colors,
  isAdmin,
  getCompanyName,
  getActivityTypeName,
  onEdit,
  onDelete,
}: ActivityRowProps) {
  const statusConfig = getStatusConfig(a.status);
  return (
    <FadeInUp delay={30 * Math.min(index, 8)}>
      <Pressable
        style={({ pressed }) => [
          styles.card,
          styles.mobileCard,
          { backgroundColor: colors.cardBg, borderColor: `${colors.textPrimary}08`, transform: [{ scale: pressed ? 0.985 : 1 }] },
        ]}
        onPress={() => onEdit(a)}
      >
        <View style={[styles.mobileCardAccent, { backgroundColor: ACCENT.amber }]} />
        <View style={styles.mobileCardContent}>
          <View style={styles.mobileCardRow}>
            <LinearGradient colors={[`${ACCENT.amber}30`, `${ACCENT.violet}20`]} style={styles.mobileAvatar}>
              <Ionicons name="pulse" size={20} color={ACCENT.amber} />
            </LinearGradient>
            <View style={styles.mobileInfo}>
              <Text style={[styles.mobileName, { color: colors.textPrimary }]} numberOfLines={1}>{a.subject}</Text>
              <View style={styles.mobileSubtitleRow}>
                <Ionicons name="business-outline" size={10} color={colors.textMuted} />
                <Text style={[styles.mobileSubtitle, { color: colors.textMuted }]} numberOfLines={1}>{getCompanyName(a.company_id)} • {getActivityTypeName(a.type_id)}</Text>
              </View>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: statusConfig.bg }]}>
              <Ionicons name={statusConfig.icon as any} size={12} color={statusConfig.text} />
              <Text style={[styles.statusBadgeText, { color: statusConfig.text }]}>{a.status}</Text>
            </View>
          </View>
          {a.due_at && (
            <View style={[styles.dueRow, { backgroundColor: `${colors.textPrimary}04` }]}>
              <Ionicons name="calendar-outline" size={12} color={ACCENT.amber} />
              <Text style={[styles.dueText, { color: colors.textSecondary }]}>Due: {new Date(a.due_at).toLocaleDateString()}</Text>
            </View>
          )}
          {isAdmin && (
            <View style={styles.mobileActions}>
              <TouchableOpacity style={[styles.mobileBtn, { backgroundColor: `${ACCENT.rose}12` }]} onPress={(e) => { e.stopPropagation?.(); onDelete(a); }} activeOpacity={0.7}>
                <Ionicons name="trash-outline" size={16} color={ACCENT.rose} />
                <Text style={[styles.mobileBtnText, { color: ACCENT.rose }]}>Delete</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Pressable>
    </FadeInUp>
  );
});

export default function ActivitiesScreen() {
  const { data: activitiesData, isLoading: loading, isFetchingNextPage: loadingMore, hasNextPage: hasMore, fetchNextPage, refetch: refetchActivities } = useActivitiesQuery();
  const activities = useMemo(() => activitiesData?.pages.flatMap(page => page.data) ?? [], [activitiesData]);
  const totalCount = activitiesData?.pages[0]?.count ?? null;

  const { data: activityTypes = [] } = useActivityTypesQuery();
  const createActivityMutation = useCreateActivity();
  const updateActivityMutation = useUpdateActivity();
  const deleteActivityMutation = useDeleteActivity();

  const { data: companiesData } = useCompaniesQuery();
  const companies = companiesData?.pages.flatMap(page => page.data) ?? [];

  const { data: contactsData } = useContactsQuery();
  const contacts = contactsData?.pages.flatMap(page => page.data) ?? [];
  const companyById = useMemo(() => Object.fromEntries(companies.map((c: Company) => [c.id, c])), [companies]);
  const contactById = useMemo(() => Object.fromEntries(contacts.map((c: Contact) => [c.id, c])), [contacts]);
  const typeById = useMemo(() => Object.fromEntries(activityTypes.map((t) => [t.id, t])), [activityTypes]);
  const { user, appUser } = useAuth();

  const { confirmDeleteWithUndo } = useConfirmDeleteWithUndo();
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [companyPickerVisible, setCompanyPickerVisible] = useState(false);
  const [contactPickerVisible, setContactPickerVisible] = useState(false);
  const [typePickerVisible, setTypePickerVisible] = useState(false);
  const [form, setForm] = useState({
    company_id: '',
    contact_id: '',
    type_id: '',
    subject: '',
    description: '',
    due_at: '',
    start_at: '',
    end_at: '',
    status: 'planned',
    outcome: '',
    assigned_to: '',
  });

  const { t, i18n } = useTranslation();
  const { colors, isDark } = useTheme();
  const isRTL = i18n.language === 'ar';
  const baseTextDirection: TextStyle = { writingDirection: isRTL ? 'rtl' : 'ltr' };
  const startTextAlign: TextStyle = { ...baseTextDirection, textAlign: isRTL ? 'right' : 'left' };
  const endTextAlign: TextStyle = { ...baseTextDirection, textAlign: isRTL ? 'left' : 'right' };
  const isAdmin = appUser?.role === 'admin' || appUser?.role === 'super-admin';

  const getCompanyName = useCallback((companyId: string) => companyById[companyId]?.name ?? '', [companyById]);
  const getContactName = useCallback((contactId: string) => {
    const c = contactById[contactId];
    return c ? `${c.first_name} ${c.last_name || ''}`.trim() : '';
  }, [contactById]);
  const getActivityTypeName = useCallback((typeId: number) => typeById[typeId]?.name ?? '', [typeById]);
  const filteredContacts = useMemo(() => (form.company_id ? contacts.filter((c: Contact) => c.company_id === form.company_id) : []), [contacts, form.company_id]);

  const openAdd = useCallback(() => {
    setEditingId(null);
    setForm({ company_id: '', contact_id: '', type_id: '', subject: '', description: '', due_at: '', start_at: '', end_at: '', status: 'planned', outcome: '', assigned_to: '' });
    setModalVisible(true);
  }, []);

  const openEdit = useCallback((activity: Activity) => {
    setEditingId(activity.id);
    setForm({
      company_id: activity.company_id || '',
      contact_id: activity.contact_id || '',
      type_id: activity.type_id?.toString() || '',
      subject: activity.subject || '',
      description: activity.description || '',
      due_at: activity.due_at ? activity.due_at.split('T')[0] : '',
      start_at: activity.start_at ? activity.start_at.split('T')[0] : '',
      end_at: activity.end_at ? activity.end_at.split('T')[0] : '',
      status: activity.status || 'planned',
      outcome: activity.outcome || '',
      assigned_to: activity.assigned_to || '',
    });
    setModalVisible(true);
  }, []);

  const handleSave = async () => {
    if (!form.company_id.trim()) {
      Alert.alert(t('common.error') || 'Error', t('activities.validation.companyRequired') || 'Company is required');
      return;
    }
    if (!form.type_id.trim()) {
      Alert.alert(t('common.error') || 'Error', t('activities.validation.typeRequired') || 'Activity type is required');
      return;
    }
    if (!form.subject.trim()) {
      Alert.alert(t('common.error') || 'Error', t('activities.validation.subjectRequired') || 'Subject is required');
      return;
    }

    setSaving(true);
    try {
      const data = {
        company_id: form.company_id,
        contact_id: form.contact_id || null,
        type_id: parseInt(form.type_id),
        subject: form.subject,
        description: form.description || null,
        due_at: form.due_at || null,
        start_at: form.start_at || null,
        end_at: form.end_at || null,
        status: form.status || 'planned',
        outcome: form.outcome || null,
        assigned_to: form.assigned_to || null,
        created_by: user?.id || null,
      };

      if (editingId) {
        await updateActivityMutation.mutateAsync({ id: editingId, updates: data });
      } else {
        await createActivityMutation.mutateAsync(data);
      }
      setModalVisible(false);
    } catch {
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = useCallback((activity: Activity) => {
    if (!isAdmin) return;

    confirmDeleteWithUndo({
      confirmTitle: t('common.delete') || 'Delete',
      confirmMessage: t('activities.deleteConfirm') || 'Are you sure you want to delete this activity?',
      cancelLabel: t('common.cancel') || 'Cancel',
      confirmLabel: t('common.delete') || 'Delete',
      successMessage: t('activities.deleted') || 'Activity deleted',
      undoSuccessMessage: t('activities.restored') || 'Activity restored',
      deleteAction: () => deleteActivityMutation.mutateAsync(activity.id),
      restoreAction: () => createActivityMutation.mutateAsync({
        company_id: activity.company_id,
        contact_id: activity.contact_id,
        type_id: activity.type_id,
        subject: activity.subject,
        description: activity.description,
        due_at: activity.due_at,
        start_at: activity.start_at,
        end_at: activity.end_at,
        status: activity.status,
        outcome: activity.outcome,
        assigned_to: activity.assigned_to,
        created_by: activity.created_by || user?.id || null,
      }),
    });
  }, [isAdmin, confirmDeleteWithUndo, t, deleteActivityMutation, createActivityMutation, user?.id]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refetchActivities();
    } finally {
      setRefreshing(false);
    }
  };

  const renderItem = useCallback(
    ({ item, index }: { item: Activity; index: number }) => (
      <ActivityRow
        activity={item}
        index={index}
        colors={colors}
        isAdmin={isAdmin}
        getCompanyName={getCompanyName}
        getActivityTypeName={getActivityTypeName}
        onEdit={openEdit}
        onDelete={handleDelete}
      />
    ),
    [colors, isAdmin, getCompanyName, getActivityTypeName, openEdit, handleDelete]
  );

  const companyPickerOptions = useMemo(() => companies.map((c: Company) => ({ value: c.id, label: c.name })), [companies]);
  const contactPickerOptions = useMemo(() => filteredContacts.map((c: Contact) => ({ value: c.id, label: `${c.first_name} ${c.last_name || ''}`.trim() })), [filteredContacts]);
  const contactPickerFirstOption = useMemo(() => ({ value: '', label: t('common.none') || 'None (Optional)' }), [t]);
  const typePickerOptions = useMemo(() => activityTypes.map((t) => ({ value: t.id.toString(), label: t.name })), [activityTypes]);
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
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={[styles.headerTitleRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={styles.headerIconWrapper}>
              <LinearGradient colors={[ACCENT.amber, ACCENT.amberDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.headerIconGradient}>
                <Ionicons name="pulse" size={20} color="#ffffff" />
              </LinearGradient>
              <LinearGradient colors={[ACCENT.amber, ACCENT.amberDark]} style={styles.headerIconGlow} />
            </View>
            <View style={styles.headerTitleContainer}>
              <Text style={[styles.title, { color: colors.textPrimary }, startTextAlign]}>{t('activities.title') || 'Activities'}</Text>
              <View style={[styles.headerSubtitle, isRTL && { flexDirection: 'row-reverse' }]}>
                <View style={[styles.onlineDot, { backgroundColor: ACCENT.emerald }]} />
                <Text style={[styles.count, { color: colors.textMuted }]}>{t('activities.countLabel', { count: totalCount ?? activities.length }) || `${totalCount ?? activities.length} total`}</Text>
              </View>
            </View>
          </View>
          <TouchableOpacity style={styles.addButton} onPress={openAdd} activeOpacity={0.85}>
            <LinearGradient colors={[ACCENT.amber, ACCENT.amberDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.addButtonGradient}>
              <View style={styles.addButtonIcon}><Ionicons name="add" size={16} color="#ffffff" /></View>
              <Text style={styles.addButtonText}>{t('activities.add') || '+ Add'}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={activities}
        keyExtractor={(item) => item.id}
        style={{ flex: 1 }}
        contentContainerStyle={[styles.listContent, activities.length === 0 && !loading && styles.emptyScrollContent]}
        alwaysBounceVertical
        overScrollMode="always"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} colors={[colors.primary]} />}
        onEndReached={() => { if (hasMore && !loadingMore && !loading) fetchNextPage(); }}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          loading ? (
            <View style={styles.skeletonContainer}>
              {[...Array(4)].map((_, i) => (<FadeInUp key={i} delay={i * 80}><SkeletonCard colors={colors} /></FadeInUp>))}
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <View style={[styles.emptyStateCard, { backgroundColor: colors.cardBg, borderColor: `${ACCENT.amber}20` }]}>
                <View style={styles.emptyDecoration}>
                  <View style={[styles.emptyDecoCircle1, { backgroundColor: `${ACCENT.amber}08` }]} />
                  <View style={[styles.emptyDecoCircle2, { backgroundColor: `${ACCENT.violet}06` }]} />
                </View>
                <View style={styles.emptyIconWrapper}>
                  <LinearGradient colors={[`${ACCENT.amber}20`, `${ACCENT.violet}15`]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.emptyIconGradient}>
                    <Ionicons name="pulse-outline" size={40} color={ACCENT.amber} />
                  </LinearGradient>
                  <View style={[styles.emptyIconRing, { borderColor: `${ACCENT.amber}30` }]} />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>{t('activities.noActivitiesTitle') || 'No Activities Yet'}</Text>
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>{t('activities.noActivitiesDescription') || 'Start tracking activities to manage\nyour business interactions'}</Text>
                <TouchableOpacity style={styles.emptyStateButton} onPress={openAdd} activeOpacity={0.9}>
                  <LinearGradient colors={[ACCENT.amber, ACCENT.amberDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.emptyStateButtonGradient}>
                    <Ionicons name="add-circle" size={20} color="#ffffff" />
                    <Text style={styles.emptyStateButtonText}>{t('activities.addFirst') || 'Log Your First Activity'}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          )
        }
        ListFooterComponent={loadingMore ? <View style={styles.footerLoader}><ActivityIndicator size="small" color={ACCENT.amber} /></View> : null}
        renderItem={renderItem}
      />

      {/* Add/Edit Modal */}
      <Modal transparent visible={modalVisible} animationType="fade" onRequestClose={() => setModalVisible(false)}>
        <View style={[styles.modalBackdrop, { backgroundColor: isDark ? 'rgba(0,0,0,0.85)' : 'rgba(0,0,0,0.5)' }]}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>{editingId ? t('activities.modal.editTitle') || 'Edit Activity' : t('activities.modal.addTitle') || 'Add Activity'}</Text>
              <TouchableOpacity style={[styles.modalCloseButton, { backgroundColor: `${colors.textPrimary}10` }]} onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScrollView} showsVerticalScrollIndicator={false}>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('activities.modal.company') || 'Company *'}</Text>
                <TouchableOpacity style={[styles.modalInput, styles.dropdownButton, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} onPress={() => setCompanyPickerVisible(true)}>
                  <Text style={[styles.dropdownText, { color: form.company_id ? colors.textPrimary : colors.textMuted }]}>{form.company_id ? getCompanyName(form.company_id) : (t('activities.modal.companyPlaceholder') || 'Select Company')}</Text>
                  <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('activities.modal.contact') || 'Contact'}</Text>
                <TouchableOpacity style={[styles.modalInput, styles.dropdownButton, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} onPress={() => { if (!form.company_id) { Alert.alert(t('common.error') || 'Error', t('activities.modal.selectCompanyFirst') || 'Please select a company first'); return; } setContactPickerVisible(true); }}>
                  <Text style={[styles.dropdownText, { color: form.contact_id ? colors.textPrimary : colors.textMuted }]}>{!form.company_id ? (t('activities.modal.selectCompanyFirst') || 'Select company first') : form.contact_id ? getContactName(form.contact_id) : (t('activities.modal.contactPlaceholder') || 'Select Contact (Optional)')}</Text>
                  <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('activities.modal.type') || 'Activity Type *'}</Text>
                <TouchableOpacity style={[styles.modalInput, styles.dropdownButton, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} onPress={() => setTypePickerVisible(true)}>
                  <Text style={[styles.dropdownText, { color: form.type_id ? colors.textPrimary : colors.textMuted }]}>{form.type_id ? getActivityTypeName(parseInt(form.type_id)) : (t('activities.modal.typePlaceholder') || 'Select Activity Type')}</Text>
                  <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('activities.modal.subject') || 'Subject *'}</Text>
                <TextInput style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} placeholder={t('activities.modal.subjectPlaceholder') || 'Activity subject'} placeholderTextColor={colors.textMuted} value={form.subject} onChangeText={(text) => setForm((f) => ({ ...f, subject: text }))} />
              </View>

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('activities.modal.description') || 'Description'}</Text>
                <TextInput style={[styles.modalInput, styles.textArea, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} placeholder={t('activities.modal.descriptionPlaceholder') || 'Description'} placeholderTextColor={colors.textMuted} value={form.description} onChangeText={(text) => setForm((f) => ({ ...f, description: text }))} multiline numberOfLines={4} />
              </View>

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('activities.modal.status') || 'Status'}</Text>
                <TextInput style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} placeholder="planned, completed, cancelled" placeholderTextColor={colors.textMuted} value={form.status} onChangeText={(text) => setForm((f) => ({ ...f, status: text }))} />
              </View>

              <DatePickerField label={t('activities.modal.dueDate') || 'Due Date'} value={form.due_at} onChange={(date) => setForm((f) => ({ ...f, due_at: date }))} placeholder="YYYY-MM-DD" colors={colors} containerStyle={styles.modalField} labelStyle={{ ...styles.modalLabel, color: colors.textMuted }} inputStyle={styles.modalInput} textStyle={{ color: colors.textPrimary }} placeholderColor={colors.textMuted} startTextAlign={startTextAlign} />
              <DatePickerField label={t('activities.modal.startDate') || 'Start Date'} value={form.start_at} onChange={(date) => setForm((f) => ({ ...f, start_at: date }))} placeholder="YYYY-MM-DD" colors={colors} containerStyle={styles.modalField} labelStyle={{ ...styles.modalLabel, color: colors.textMuted }} inputStyle={styles.modalInput} textStyle={{ color: colors.textPrimary }} placeholderColor={colors.textMuted} startTextAlign={startTextAlign} />
              <DatePickerField label={t('activities.modal.endDate') || 'End Date'} value={form.end_at} onChange={(date) => setForm((f) => ({ ...f, end_at: date }))} placeholder="YYYY-MM-DD" colors={colors} containerStyle={styles.modalField} labelStyle={{ ...styles.modalLabel, color: colors.textMuted }} inputStyle={styles.modalInput} textStyle={{ color: colors.textPrimary }} placeholderColor={colors.textMuted} startTextAlign={startTextAlign} />

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('activities.modal.outcome') || 'Outcome'}</Text>
                <TextInput style={[styles.modalInput, styles.textArea, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} placeholder={t('activities.modal.outcomePlaceholder') || 'Outcome'} placeholderTextColor={colors.textMuted} value={form.outcome} onChangeText={(text) => setForm((f) => ({ ...f, outcome: text }))} multiline numberOfLines={3} />
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.modalButton, styles.modalButtonSecondary, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} onPress={() => setModalVisible(false)}>
                <Text style={[styles.modalButtonSecondaryText, { color: colors.textPrimary }]}>{t('common.cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, saving && { opacity: 0.6 }]} onPress={handleSave} disabled={saving} activeOpacity={0.85}>
                <LinearGradient colors={[ACCENT.amber, ACCENT.amberDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.modalButtonPrimaryGradient}>
                  {saving ? <ActivityIndicator size="small" color="#ffffff" /> : <Text style={styles.modalButtonPrimaryText}>{t('common.save')}</Text>}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <PickerModal<string>
        visible={companyPickerVisible}
        onClose={() => setCompanyPickerVisible(false)}
        title={t('activities.modal.company') || 'Select Company'}
        options={companyPickerOptions}
        selectedValue={form.company_id || null}
        onSelect={(id) => { setForm((f) => ({ ...f, company_id: id, contact_id: '' })); setCompanyPickerVisible(false); }}
        emptyMessage={t('companies.noCompanies') || 'No companies available'}
        colors={pickerColors}
      />
      <PickerModal<string>
        visible={contactPickerVisible}
        onClose={() => setContactPickerVisible(false)}
        title={t('activities.modal.contact') || 'Select Contact'}
        options={contactPickerOptions}
        selectedValue={form.contact_id || null}
        onSelect={(id) => setForm((f) => ({ ...f, contact_id: id }))}
        emptyMessage={t('contacts.noContacts') || 'No contacts available for this company'}
        firstOption={contactPickerFirstOption}
        colors={pickerColors}
      />
      <PickerModal<string>
        visible={typePickerVisible}
        onClose={() => setTypePickerVisible(false)}
        title={t('activities.modal.type') || 'Select Activity Type'}
        options={typePickerOptions}
        selectedValue={form.type_id || null}
        onSelect={(id) => setForm((f) => ({ ...f, type_id: id }))}
        emptyMessage={t('activities.noTypes') || 'No activity types available'}
        colors={pickerColors}
      />
    </ScreenShell>
  );
}
