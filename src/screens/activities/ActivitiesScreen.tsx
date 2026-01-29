import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, ScrollView, Modal, TextInput, TouchableOpacity, Pressable, ActivityIndicator, Alert, TextStyle, RefreshControl, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ScreenShell from '../../components/ScreenShell';
import FadeInUp from '../../components/FadeInUp';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../state/ThemeContext';
import { useActivities } from '../../hooks/useActivities';
import { useCompaniesQuery } from '../../queries/companies/queries';
import { useContactsQuery } from '../../queries/contacts/queries';
import { useAuth } from '../../hooks/useAuth';
import { Activity, Company, Contact } from '../../types/database';
import { useToast } from '../../context/ToastContext';
import { useConfirmDeleteWithUndo } from '../../hooks/useConfirmDeleteWithUndo';
import DatePickerField from '../../components/DatePickerField';
import { ACCENT } from '../../styles/designSystem';

// Skeleton Card Component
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

// Status config
const getStatusConfig = (status: string) => {
  const configs: Record<string, { bg: string; text: string; icon: string }> = {
    planned: { bg: `${ACCENT.sky}20`, text: ACCENT.sky, icon: 'time-outline' },
    completed: { bg: `${ACCENT.emerald}20`, text: ACCENT.emerald, icon: 'checkmark-circle' },
    cancelled: { bg: `${ACCENT.rose}20`, text: ACCENT.rose, icon: 'close-circle' },
  };
  return configs[status] || configs.planned;
};

export default function ActivitiesScreen() {
  const { activities, activityTypes, loading, loadingMore, hasMore, totalCount, refetch: refetchActivities, fetchMore, createActivity, updateActivity, deleteActivity } = useActivities();
  const { data: companiesData } = useCompaniesQuery();
  const companies = companiesData?.pages.flatMap(page => page.data) ?? [];

  const { data: contactsData } = useContactsQuery();
  const contacts = contactsData?.pages.flatMap(page => page.data) ?? [];
  const { user, appUser } = useAuth();

  // React Query handles refetching automatically, no need for useFocusEffect
  const { showError } = useToast();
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

  const getCompanyName = (companyId: string) => {
    const company = companies.find((c: Company) => c.id === companyId);
    return company?.name || '';
  };

  const getContactName = (contactId: string) => {
    const contact = contacts.find((c: Contact) => c.id === contactId);
    if (!contact) return '';
    return `${contact.first_name} ${contact.last_name || ''}`.trim();
  };

  const getActivityTypeName = (typeId: number) => {
    const type = activityTypes.find((t) => t.id === typeId);
    return type?.name || '';
  };

  const getFilteredContacts = () => {
    if (!form.company_id) return [];
    return contacts.filter((c: Contact) => c.company_id === form.company_id);
  };

  const openAdd = () => {
    setEditingId(null);
    setForm({ company_id: '', contact_id: '', type_id: '', subject: '', description: '', due_at: '', start_at: '', end_at: '', status: 'planned', outcome: '', assigned_to: '' });
    setModalVisible(true);
  };

  const openEdit = (activity: Activity) => {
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
  };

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
        const { error } = await updateActivity(editingId, data);
        if (error) showError(error.message || 'Failed to update activity');
        else setModalVisible(false);
      } else {
        const { error } = await createActivity(data);
        if (error) showError(error.message || 'Failed to create activity');
        else setModalVisible(false);
      }
    } catch (error: any) {
      showError(error.message || 'An error occurred');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (activity: Activity) => {
    if (!isAdmin) {
      showError(t('common.notAuthorized') || 'Only administrators can delete items');
      return;
    }

    confirmDeleteWithUndo({
      confirmTitle: t('common.delete') || 'Delete',
      confirmMessage: t('activities.deleteConfirm') || 'Are you sure you want to delete this activity?',
      cancelLabel: t('common.cancel') || 'Cancel',
      confirmLabel: t('common.delete') || 'Delete',
      successMessage: t('activities.deleted') || 'Activity deleted',
      undoSuccessMessage: t('activities.restored') || 'Activity restored',
      deleteAction: () => deleteActivity(activity.id),
      restoreAction: () => createActivity({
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
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([refetchActivities()]);
    } finally {
      setRefreshing(false);
    }
  };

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
        onEndReached={() => { if (hasMore && !loadingMore && !loading) fetchMore(); }}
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
        renderItem={({ item: a, index }) => {
          const statusConfig = getStatusConfig(a.status);
          return (
            <FadeInUp delay={30 * Math.min(index, 8)}>
              <Pressable
                style={({ pressed }) => [
                  styles.card,
                  styles.mobileCard,
                  { backgroundColor: colors.cardBg, borderColor: `${colors.textPrimary}08`, transform: [{ scale: pressed ? 0.985 : 1 }] },
                ]}
                onPress={() => openEdit(a)}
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
                      <TouchableOpacity style={[styles.mobileBtn, { backgroundColor: `${ACCENT.rose}12` }]} onPress={(e) => { e.stopPropagation?.(); handleDelete(a); }} activeOpacity={0.7}>
                        <Ionicons name="trash-outline" size={16} color={ACCENT.rose} />
                        <Text style={[styles.mobileBtnText, { color: ACCENT.rose }]}>Delete</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              </Pressable>
            </FadeInUp>
          );
        }}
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
                  <Text style={[styles.dropdownText, { color: form.contact_id ? colors.textPrimary : colors.textMuted }]}>{!form.company_id ? 'Select company first' : form.contact_id ? getContactName(form.contact_id) : (t('activities.modal.contactPlaceholder') || 'Select Contact (Optional)')}</Text>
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

      {/* Company Picker Modal */}
      <Modal transparent visible={companyPickerVisible} animationType="slide" onRequestClose={() => setCompanyPickerVisible(false)} presentationStyle="overFullScreen">
        <View style={[styles.pickerBackdrop, { backgroundColor: isDark ? 'rgba(0,0,0,0.85)' : 'rgba(0,0,0,0.5)' }]}>
          <View style={[styles.pickerContainer, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <View style={[styles.pickerHeader, { borderBottomColor: colors.cardBorder }]}>
              <Text style={[styles.pickerTitle, { color: colors.textPrimary }]}>{t('activities.modal.company') || 'Select Company'}</Text>
              <TouchableOpacity onPress={() => setCompanyPickerVisible(false)}><Ionicons name="close" size={24} color={colors.textMuted} /></TouchableOpacity>
            </View>
            <ScrollView style={styles.pickerList}>
              {companies.length === 0 ? (
                <View style={styles.pickerEmpty}><Text style={[styles.pickerEmptyText, { color: colors.textMuted }]}>{t('companies.noCompanies') || 'No companies available'}</Text></View>
              ) : (
                companies.map((company: Company) => (
                  <TouchableOpacity key={company.id} style={[styles.pickerItem, { borderBottomColor: colors.cardBorder }, form.company_id === company.id && { backgroundColor: `${ACCENT.amber}10` }]} onPress={() => { setForm((f) => ({ ...f, company_id: company.id, contact_id: '' })); setCompanyPickerVisible(false); }}>
                    <Text style={[styles.pickerItemText, { color: colors.textPrimary }]}>{company.name}</Text>
                    {form.company_id === company.id && <Ionicons name="checkmark" size={20} color={ACCENT.amber} />}
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Contact Picker Modal */}
      <Modal transparent visible={contactPickerVisible} animationType="slide" onRequestClose={() => setContactPickerVisible(false)} presentationStyle="overFullScreen">
        <View style={[styles.pickerBackdrop, { backgroundColor: isDark ? 'rgba(0,0,0,0.85)' : 'rgba(0,0,0,0.5)' }]}>
          <View style={[styles.pickerContainer, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <View style={[styles.pickerHeader, { borderBottomColor: colors.cardBorder }]}>
              <Text style={[styles.pickerTitle, { color: colors.textPrimary }]}>{t('activities.modal.contact') || 'Select Contact'}</Text>
              <TouchableOpacity onPress={() => setContactPickerVisible(false)}><Ionicons name="close" size={24} color={colors.textMuted} /></TouchableOpacity>
            </View>
            <ScrollView style={styles.pickerList}>
              <TouchableOpacity style={[styles.pickerItem, { borderBottomColor: colors.cardBorder }, !form.contact_id && { backgroundColor: `${ACCENT.amber}10` }]} onPress={() => { setForm((f) => ({ ...f, contact_id: '' })); setContactPickerVisible(false); }}>
                <Text style={[styles.pickerItemText, { color: colors.textPrimary }]}>{t('common.none') || 'None (Optional)'}</Text>
                {!form.contact_id && <Ionicons name="checkmark" size={20} color={ACCENT.amber} />}
              </TouchableOpacity>
              {getFilteredContacts().length === 0 ? (
                <View style={styles.pickerEmpty}><Text style={[styles.pickerEmptyText, { color: colors.textMuted }]}>{t('contacts.noContacts') || 'No contacts available for this company'}</Text></View>
              ) : (
                getFilteredContacts().map((contact: Contact) => (
                  <TouchableOpacity key={contact.id} style={[styles.pickerItem, { borderBottomColor: colors.cardBorder }, form.contact_id === contact.id && { backgroundColor: `${ACCENT.amber}10` }]} onPress={() => { setForm((f) => ({ ...f, contact_id: contact.id })); setContactPickerVisible(false); }}>
                    <Text style={[styles.pickerItemText, { color: colors.textPrimary }]}>{`${contact.first_name} ${contact.last_name || ''}`.trim()}</Text>
                    {form.contact_id === contact.id && <Ionicons name="checkmark" size={20} color={ACCENT.amber} />}
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Activity Type Picker Modal */}
      <Modal transparent visible={typePickerVisible} animationType="slide" onRequestClose={() => setTypePickerVisible(false)} presentationStyle="overFullScreen">
        <View style={[styles.pickerBackdrop, { backgroundColor: isDark ? 'rgba(0,0,0,0.85)' : 'rgba(0,0,0,0.5)' }]}>
          <View style={[styles.pickerContainer, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <View style={[styles.pickerHeader, { borderBottomColor: colors.cardBorder }]}>
              <Text style={[styles.pickerTitle, { color: colors.textPrimary }]}>{t('activities.modal.type') || 'Select Activity Type'}</Text>
              <TouchableOpacity onPress={() => setTypePickerVisible(false)}><Ionicons name="close" size={24} color={colors.textMuted} /></TouchableOpacity>
            </View>
            <ScrollView style={styles.pickerList}>
              {activityTypes.length === 0 ? (
                <View style={styles.pickerEmpty}><Text style={[styles.pickerEmptyText, { color: colors.textMuted }]}>{t('activities.noTypes') || 'No activity types available'}</Text></View>
              ) : (
                activityTypes.map((type) => (
                  <TouchableOpacity key={type.id} style={[styles.pickerItem, { borderBottomColor: colors.cardBorder }, form.type_id === type.id.toString() && { backgroundColor: `${ACCENT.amber}10` }]} onPress={() => { setForm((f) => ({ ...f, type_id: type.id.toString() })); setTypePickerVisible(false); }}>
                    <Text style={[styles.pickerItemText, { color: colors.textPrimary }]}>{type.name}</Text>
                    {form.type_id === type.id.toString() && <Ionicons name="checkmark" size={20} color={ACCENT.amber} />}
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: 10, paddingHorizontal: 16 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerIconWrapper: { position: 'relative' },
  headerIconGradient: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  headerIconGlow: { position: 'absolute', top: 4, left: 4, right: 4, bottom: -4, borderRadius: 12, opacity: 0.25, zIndex: -1 },
  headerTitleContainer: { gap: 1 },
  headerSubtitle: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  onlineDot: { width: 5, height: 5, borderRadius: 3 },
  title: { fontSize: 20, fontWeight: '800', letterSpacing: -0.4 },
  count: { fontSize: 12, fontWeight: '500' },
  addButton: { borderRadius: 12, overflow: 'hidden', ...Platform.select({ ios: { shadowColor: '#f59e0b', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.25, shadowRadius: 6 }, android: { elevation: 3 } }) },
  addButtonGradient: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 12, paddingRight: 14, paddingVertical: 10 },
  addButtonIcon: { width: 22, height: 22, borderRadius: 7, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  addButtonText: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
  listContent: { paddingBottom: 24, paddingHorizontal: 16, gap: 10 },
  emptyScrollContent: { flexGrow: 1, justifyContent: 'center' },
  card: { flexDirection: 'row', alignItems: 'center', borderRadius: 18, paddingLeft: 0, paddingRight: 16, paddingVertical: 14, borderWidth: 1, overflow: 'hidden', ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 12 }, android: { elevation: 3 } }) },
  mobileCard: { flexDirection: 'column', padding: 0, borderRadius: 16, overflow: 'hidden' },
  mobileCardAccent: { height: 3, width: '100%' },
  mobileCardContent: { padding: 14, gap: 12 },
  mobileCardRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mobileAvatar: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  mobileInfo: { flex: 1, gap: 3 },
  mobileName: { fontSize: 15, fontWeight: '700', letterSpacing: -0.3 },
  mobileSubtitleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  mobileSubtitle: { fontSize: 12, fontWeight: '500' },
  dueRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 8 },
  dueText: { fontSize: 13, fontWeight: '500' },
  mobileActions: { flexDirection: 'row', gap: 8 },
  mobileBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 10 },
  mobileBtnText: { fontSize: 13, fontWeight: '600' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  statusBadgeText: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.3 },
  skeletonContainer: { paddingHorizontal: 0, gap: 12 },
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
  emptyStateButton: { borderRadius: 14, overflow: 'hidden', ...Platform.select({ ios: { shadowColor: '#f59e0b', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 }, android: { elevation: 4 } }) },
  emptyStateButtonGradient: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 24, paddingVertical: 14 },
  emptyStateButtonText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  footerLoader: { paddingVertical: 16, alignItems: 'center' },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  modalCard: { width: '90%', maxWidth: 400, maxHeight: '85%', borderRadius: 24, padding: 20, borderWidth: 1 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  modalCloseButton: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  modalScrollView: { maxHeight: 500 },
  modalField: { marginBottom: 16 },
  modalLabel: { fontSize: 12, fontWeight: '600', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.3 },
  modalInput: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
  textArea: { minHeight: 100, textAlignVertical: 'top' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 20, gap: 10 },
  modalButton: { borderRadius: 12, overflow: 'hidden' },
  modalButtonSecondary: { borderWidth: 1, paddingHorizontal: 20, paddingVertical: 12 },
  modalButtonSecondaryText: { fontSize: 14, fontWeight: '600' },
  modalButtonPrimaryGradient: { paddingHorizontal: 20, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  modalButtonPrimaryText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  dropdownButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingRight: 10 },
  dropdownText: { flex: 1, fontSize: 13 },
  pickerBackdrop: { flex: 1, justifyContent: 'flex-end' },
  pickerContainer: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, maxHeight: '70%' },
  pickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1 },
  pickerTitle: { fontSize: 18, fontWeight: '700' },
  pickerList: { maxHeight: 400 },
  pickerItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1 },
  pickerItemText: { fontSize: 15, fontWeight: '500' },
  pickerEmpty: { padding: 40, alignItems: 'center' },
  pickerEmptyText: { fontSize: 14 },
});
