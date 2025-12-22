import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Modal, TextInput, TouchableOpacity, Pressable, ActivityIndicator, Alert, TextStyle, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenShell from '../../components/ScreenShell';
import FadeInUp from '../../components/FadeInUp';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../state/ThemeContext';
import { useActivities } from '../../hooks/useActivities';
import { useCompanies } from '../../hooks/useCompanies';
import { useContacts } from '../../hooks/useContacts';
import { useOpportunities } from '../../hooks/useOpportunities';
import { useAuth } from '../../hooks/useAuth';
import { Activity } from '../../types/database';
import { useToast } from '../../context/ToastContext';
import { useConfirmDeleteWithUndo } from '../../hooks/useConfirmDeleteWithUndo';
import DatePickerField from '../../components/DatePickerField';

export default function ActivitiesScreen() {
  const { activities, activityTypes, loading, refetch: refetchActivities, createActivity, updateActivity, deleteActivity } = useActivities();
  const { companies, refetch: refetchCompanies } = useCompanies();
  const { contacts, refetch: refetchContacts } = useContacts();
  const { opportunities, refetch: refetchOpportunities } = useOpportunities();
  const { user, appUser } = useAuth();
  const { showError } = useToast();
  const { confirmDeleteWithUndo } = useConfirmDeleteWithUndo();
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [companyPickerVisible, setCompanyPickerVisible] = useState(false);
  const [contactPickerVisible, setContactPickerVisible] = useState(false);
  const [opportunityPickerVisible, setOpportunityPickerVisible] = useState(false);
  const [typePickerVisible, setTypePickerVisible] = useState(false);
  const [assignedToPickerVisible, setAssignedToPickerVisible] = useState(false);
  const [form, setForm] = useState({
    company_id: '',
    contact_id: '',
    opportunity_id: '',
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
  const { colors } = useTheme();
  const isRTL = i18n.language === 'ar';
  const baseTextDirection: TextStyle = { writingDirection: isRTL ? 'rtl' : 'ltr' };
  const startTextAlign: TextStyle = { ...baseTextDirection, textAlign: isRTL ? 'right' : 'left' };
  const endTextAlign: TextStyle = { ...baseTextDirection, textAlign: isRTL ? 'left' : 'right' };
  const isAdmin = appUser?.role === 'admin' || appUser?.role === 'super-admin';

  const getCompanyName = (companyId: string) => {
    const company = companies.find((c) => c.id === companyId);
    return company?.name || '';
  };

  const getContactName = (contactId: string) => {
    const contact = contacts.find((c) => c.id === contactId);
    if (!contact) return '';
    return `${contact.first_name} ${contact.last_name || ''}`.trim();
  };

  const getOpportunityName = (opportunityId: string) => {
    const opp = opportunities.find((o) => o.id === opportunityId);
    return opp?.name || '';
  };

  const getActivityTypeName = (typeId: number) => {
    const type = activityTypes.find((t) => t.id === typeId);
    return type?.name || '';
  };

  const getFilteredContacts = () => {
    if (!form.company_id) return [];
    return contacts.filter((c) => c.company_id === form.company_id);
  };

  const openAdd = () => {
    setEditingId(null);
    setForm({
      company_id: '',
      contact_id: '',
      opportunity_id: '',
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
    setModalVisible(true);
  };

  const openEdit = (activity: Activity) => {
    setEditingId(activity.id);
    setForm({
      company_id: activity.company_id || '',
      contact_id: activity.contact_id || '',
      opportunity_id: activity.opportunity_id || '',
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
      Alert.alert(
        t('common.error') || 'Error',
        t('activities.validation.companyRequired') || 'Company is required'
      );
      return;
    }

    if (!form.type_id.trim()) {
      Alert.alert(
        t('common.error') || 'Error',
        t('activities.validation.typeRequired') || 'Activity type is required'
      );
      return;
    }

    if (!form.subject.trim()) {
      Alert.alert(
        t('common.error') || 'Error',
        t('activities.validation.subjectRequired') || 'Subject is required'
      );
      return;
    }

    setSaving(true);
    try {
      const data = {
        company_id: form.company_id,
        contact_id: form.contact_id || null,
        opportunity_id: form.opportunity_id || null,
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
        if (error) {
          showError(error.message || 'Failed to update activity');
        } else {
          setModalVisible(false);
        }
      } else {
        const { error } = await createActivity(data);
        if (error) {
          showError(error.message || 'Failed to create activity');
        } else {
          setModalVisible(false);
        }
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
      restoreAction: () =>
        createActivity({
          company_id: activity.company_id,
          contact_id: activity.contact_id,
          opportunity_id: activity.opportunity_id,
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
      await Promise.all([
        refetchActivities(),
        refetchCompanies(),
        refetchContacts(),
        refetchOpportunities(),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <ScreenShell>
      <View style={[styles.header, isRTL && styles.rowReverse]}>
        <View>
          <Text style={[styles.title, { color: colors.textPrimary }, startTextAlign]}>
            {t('activities.title') || 'Activities'}
          </Text>
          <Text style={[styles.count, { color: colors.textMuted }, startTextAlign]}>
            {t('activities.countLabel', { count: activities.length }) || `${activities.length} total`}
          </Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={openAdd}>
          <Text style={styles.addButtonText}>
            {t('activities.add') || '+ Add'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.listContent,
          (loading || activities.length === 0) && styles.emptyScrollContent,
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {loading ? (
          <View style={styles.emptyContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : activities.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              {t('activities.noActivities') || 'No activities yet'}
            </Text>
          </View>
        ) : (
          activities.map((a, index) => (
            <FadeInUp key={a.id} delay={60 * index}>
              <Pressable
                style={[
                  styles.card,
                  isRTL && styles.rowReverse,
                  { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                ]}
                onPress={() => openEdit(a)}
              >
                <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                  <Text style={[styles.subject, { color: colors.textPrimary }, startTextAlign]}>
                    {a.subject}
                  </Text>
                  <Text style={[styles.meta, { color: colors.textMuted }, startTextAlign]}>
                    {getCompanyName(a.company_id)} • {getActivityTypeName(a.type_id)}
                  </Text>
                  {a.due_at && (
                    <Text style={[styles.meta, { color: colors.textMuted }, startTextAlign]}>
                      {(t('activities.modal.dueDate') || 'Due Date') +
                        ': ' +
                        new Date(a.due_at).toLocaleDateString()}
                    </Text>
                  )}
                </View>
                {isAdmin && (
                  <TouchableOpacity
                    onPress={() => handleDelete(a)}
                    style={[styles.deleteButton, isRTL && styles.rowReverse]}
                  >
                    <Ionicons name="trash-outline" size={18} color="#ef4444" />
                  </TouchableOpacity>
                )}
              </Pressable>
            </FadeInUp>
          ))
        )}
      </ScrollView>

      <Modal
        transparent
        visible={modalVisible}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.cardBorder },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              {editingId
                ? t('activities.modal.editTitle') || 'Edit Activity'
                : t('activities.modal.addTitle') || 'Add Activity'}
            </Text>

            <ScrollView style={styles.modalScrollView} showsVerticalScrollIndicator={false}>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('activities.modal.company') || 'Company *'}
                </Text>
                <TouchableOpacity
                  style={[styles.modalInput, styles.dropdownButton, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                  onPress={() => setCompanyPickerVisible(true)}
                >
                  <Text style={[
                    styles.dropdownText,
                    { color: form.company_id ? colors.textPrimary : '#6b7280' }
                  ]}>
                    {form.company_id ? getCompanyName(form.company_id) : (t('activities.modal.companyPlaceholder') || 'Select Company')}
                  </Text>
                  <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('activities.modal.contact') || 'Contact'}
                </Text>
                <TouchableOpacity
                  style={[
                    styles.modalInput,
                    styles.dropdownButton,
                    { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }
                  ]}
                  onPress={() => {
                    if (!form.company_id) {
                      Alert.alert(
                        t('common.error') || 'Error',
                        t('activities.modal.selectCompanyFirst') || 'Please select a company first'
                      );
                      return;
                    }
                    setContactPickerVisible(true);
                  }}
                >
                  <Text style={[
                    styles.dropdownText,
                    { color: form.contact_id ? colors.textPrimary : '#6b7280' }
                  ]}>
                    {!form.company_id
                      ? (t('activities.modal.selectCompanyFirst') || 'Select company first')
                      : form.contact_id
                        ? getContactName(form.contact_id)
                        : (t('activities.modal.contactPlaceholder') || 'Select Contact (Optional)')}
                  </Text>
                  <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('activities.modal.opportunity') || 'Opportunity'}
                </Text>
                <TouchableOpacity
                  style={[styles.modalInput, styles.dropdownButton, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                  onPress={() => setOpportunityPickerVisible(true)}
                >
                  <Text style={[
                    styles.dropdownText,
                    { color: form.opportunity_id ? colors.textPrimary : '#6b7280' }
                  ]}>
                    {form.opportunity_id ? getOpportunityName(form.opportunity_id) : (t('activities.modal.opportunityPlaceholder') || 'Select Opportunity (Optional)')}
                  </Text>
                  <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('activities.modal.type') || 'Activity Type *'}
                </Text>
                <TouchableOpacity
                  style={[styles.modalInput, styles.dropdownButton, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                  onPress={() => setTypePickerVisible(true)}
                >
                  <Text style={[
                    styles.dropdownText,
                    { color: form.type_id ? colors.textPrimary : '#6b7280' }
                  ]}>
                    {form.type_id ? getActivityTypeName(parseInt(form.type_id)) : (t('activities.modal.typePlaceholder') || 'Select Activity Type')}
                  </Text>
                  <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('activities.modal.subject') || 'Subject *'}
                </Text>
                <TextInput
                  style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                  placeholder={t('activities.modal.subjectPlaceholder') || 'Activity subject'}
                  placeholderTextColor="#6b7280"
                  value={form.subject}
                  onChangeText={(text) => setForm((f) => ({ ...f, subject: text }))}
                />
              </View>

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('activities.modal.description') || 'Description'}
                </Text>
                <TextInput
                  style={[styles.modalInput, styles.textArea, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                  placeholder={t('activities.modal.descriptionPlaceholder') || 'Description'}
                  placeholderTextColor="#6b7280"
                  value={form.description}
                  onChangeText={(text) => setForm((f) => ({ ...f, description: text }))}
                  multiline
                  numberOfLines={4}
                />
              </View>

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('activities.modal.status') || 'Status'}
                </Text>
                <TextInput
                  style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                  placeholder="planned, completed, cancelled"
                  placeholderTextColor="#6b7280"
                  value={form.status}
                  onChangeText={(text) => setForm((f) => ({ ...f, status: text }))}
                />
              </View>

              <DatePickerField
                label={t('activities.modal.dueDate') || 'Due Date'}
                value={form.due_at}
                onChange={(date) => setForm((f) => ({ ...f, due_at: date }))}
                placeholder="YYYY-MM-DD"
                colors={colors}
                containerStyle={styles.modalField}
                labelStyle={{ ...styles.modalLabel, color: colors.textMuted }}
                inputStyle={styles.modalInput}
                textStyle={{ color: colors.textPrimary }}
                placeholderColor="#6b7280"
                startTextAlign={startTextAlign}
              />

              <DatePickerField
                label={t('activities.modal.startDate') || 'Start Date'}
                value={form.start_at}
                onChange={(date) => setForm((f) => ({ ...f, start_at: date }))}
                placeholder="YYYY-MM-DD"
                colors={colors}
                containerStyle={styles.modalField}
                labelStyle={{ ...styles.modalLabel, color: colors.textMuted }}
                inputStyle={styles.modalInput}
                textStyle={{ color: colors.textPrimary }}
                placeholderColor="#6b7280"
                startTextAlign={startTextAlign}
              />

              <DatePickerField
                label={t('activities.modal.endDate') || 'End Date'}
                value={form.end_at}
                onChange={(date) => setForm((f) => ({ ...f, end_at: date }))}
                placeholder="YYYY-MM-DD"
                colors={colors}
                containerStyle={styles.modalField}
                labelStyle={{ ...styles.modalLabel, color: colors.textMuted }}
                inputStyle={styles.modalInput}
                textStyle={{ color: colors.textPrimary }}
                placeholderColor="#6b7280"
                startTextAlign={startTextAlign}
              />

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('activities.modal.outcome') || 'Outcome'}
                </Text>
                <TextInput
                  style={[styles.modalInput, styles.textArea, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                  placeholder={t('activities.modal.outcomePlaceholder') || 'Outcome'}
                  placeholderTextColor="#6b7280"
                  value={form.outcome}
                  onChangeText={(text) => setForm((f) => ({ ...f, outcome: text }))}
                  multiline
                  numberOfLines={3}
                />
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonSecondary]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.modalButtonSecondaryText}>
                  {t('common.cancel')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  styles.modalButtonPrimary,
                  saving && { opacity: 0.6 },
                ]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.modalButtonPrimaryText}>
                    {t('common.save')}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Company Picker Modal */}
      <Modal
        transparent
        visible={companyPickerVisible}
        animationType="slide"
        onRequestClose={() => setCompanyPickerVisible(false)}
      >
        <View style={styles.pickerBackdrop}>
          <View style={[styles.pickerContainer, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <View style={styles.pickerHeader}>
              <Text style={[styles.pickerTitle, { color: colors.textPrimary }]}>
                {t('activities.modal.company') || 'Select Company'}
              </Text>
              <TouchableOpacity onPress={() => setCompanyPickerVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.pickerList}>
              {companies.length === 0 ? (
                <View style={styles.pickerEmpty}>
                  <Text style={[styles.pickerEmptyText, { color: colors.textMuted }]}>
                    {t('companies.noCompanies') || 'No companies available'}
                  </Text>
                </View>
              ) : (
                companies.map((company) => (
                  <TouchableOpacity
                    key={company.id}
                    style={[
                      styles.pickerItem,
                      form.company_id === company.id && styles.pickerItemSelected,
                      { borderBottomColor: colors.cardBorder }
                    ]}
                    onPress={() => {
                      setForm((f) => ({ ...f, company_id: company.id, contact_id: '' }));
                      setCompanyPickerVisible(false);
                    }}
                  >
                    <Text style={[styles.pickerItemText, { color: colors.textPrimary }]}>
                      {company.name}
                    </Text>
                    {form.company_id === company.id && (
                      <Ionicons name="checkmark" size={20} color={colors.primary} />
                    )}
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Contact Picker Modal */}
      <Modal
        transparent
        visible={contactPickerVisible}
        animationType="slide"
        onRequestClose={() => setContactPickerVisible(false)}
      >
        <View style={styles.pickerBackdrop}>
          <View style={[styles.pickerContainer, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <View style={styles.pickerHeader}>
              <Text style={[styles.pickerTitle, { color: colors.textPrimary }]}>
                {t('activities.modal.contact') || 'Select Contact'}
              </Text>
              <TouchableOpacity onPress={() => setContactPickerVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.pickerList}>
              <TouchableOpacity
                style={[
                  styles.pickerItem,
                  !form.contact_id && styles.pickerItemSelected,
                  { borderBottomColor: colors.cardBorder }
                ]}
                onPress={() => {
                  setForm((f) => ({ ...f, contact_id: '' }));
                  setContactPickerVisible(false);
                }}
              >
                <Text style={[styles.pickerItemText, { color: colors.textPrimary }]}>
                  {t('common.none') || 'None (Optional)'}
                </Text>
                {!form.contact_id && (
                  <Ionicons name="checkmark" size={20} color={colors.primary} />
                )}
              </TouchableOpacity>
              {getFilteredContacts().length === 0 ? (
                <View style={styles.pickerEmpty}>
                  <Text style={[styles.pickerEmptyText, { color: colors.textMuted }]}>
                    {t('contacts.noContacts') || 'No contacts available for this company'}
                  </Text>
                </View>
              ) : (
                getFilteredContacts().map((contact) => (
                  <TouchableOpacity
                    key={contact.id}
                    style={[
                      styles.pickerItem,
                      form.contact_id === contact.id && styles.pickerItemSelected,
                      { borderBottomColor: colors.cardBorder }
                    ]}
                    onPress={() => {
                      setForm((f) => ({ ...f, contact_id: contact.id }));
                      setContactPickerVisible(false);
                    }}
                  >
                    <Text style={[styles.pickerItemText, { color: colors.textPrimary }]}>
                      {`${contact.first_name} ${contact.last_name || ''}`.trim()}
                    </Text>
                    {form.contact_id === contact.id && (
                      <Ionicons name="checkmark" size={20} color={colors.primary} />
                    )}
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Opportunity Picker Modal */}
      <Modal
        transparent
        visible={opportunityPickerVisible}
        animationType="slide"
        onRequestClose={() => setOpportunityPickerVisible(false)}
      >
        <View style={styles.pickerBackdrop}>
          <View style={[styles.pickerContainer, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <View style={styles.pickerHeader}>
              <Text style={[styles.pickerTitle, { color: colors.textPrimary }]}>
                {t('activities.modal.opportunity') || 'Select Opportunity'}
              </Text>
              <TouchableOpacity onPress={() => setOpportunityPickerVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.pickerList}>
              <TouchableOpacity
                style={[
                  styles.pickerItem,
                  !form.opportunity_id && styles.pickerItemSelected,
                  { borderBottomColor: colors.cardBorder }
                ]}
                onPress={() => {
                  setForm((f) => ({ ...f, opportunity_id: '' }));
                  setOpportunityPickerVisible(false);
                }}
              >
                <Text style={[styles.pickerItemText, { color: colors.textPrimary }]}>
                  {t('common.none') || 'None (Optional)'}
                </Text>
                {!form.opportunity_id && (
                  <Ionicons name="checkmark" size={20} color={colors.primary} />
                )}
              </TouchableOpacity>
              {opportunities.map((opp) => (
                <TouchableOpacity
                  key={opp.id}
                  style={[
                    styles.pickerItem,
                    form.opportunity_id === opp.id && styles.pickerItemSelected,
                    { borderBottomColor: colors.cardBorder }
                  ]}
                  onPress={() => {
                    setForm((f) => ({ ...f, opportunity_id: opp.id }));
                    setOpportunityPickerVisible(false);
                  }}
                >
                  <Text style={[styles.pickerItemText, { color: colors.textPrimary }]}>
                    {opp.name}
                  </Text>
                  {form.opportunity_id === opp.id && (
                    <Ionicons name="checkmark" size={20} color={colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Activity Type Picker Modal */}
      <Modal
        transparent
        visible={typePickerVisible}
        animationType="slide"
        onRequestClose={() => setTypePickerVisible(false)}
      >
        <View style={styles.pickerBackdrop}>
          <View style={[styles.pickerContainer, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <View style={styles.pickerHeader}>
              <Text style={[styles.pickerTitle, { color: colors.textPrimary }]}>
                {t('activities.modal.type') || 'Select Activity Type'}
              </Text>
              <TouchableOpacity onPress={() => setTypePickerVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.pickerList}>
              {activityTypes.length === 0 ? (
                <View style={styles.pickerEmpty}>
                  <Text style={[styles.pickerEmptyText, { color: colors.textMuted }]}>
                    {t('activities.noTypes') || 'No activity types available'}
                  </Text>
                </View>
              ) : (
                activityTypes.map((type) => (
                  <TouchableOpacity
                    key={type.id}
                    style={[
                      styles.pickerItem,
                      form.type_id === type.id.toString() && styles.pickerItemSelected,
                      { borderBottomColor: colors.cardBorder }
                    ]}
                    onPress={() => {
                      setForm((f) => ({ ...f, type_id: type.id.toString() }));
                      setTypePickerVisible(false);
                    }}
                  >
                    <Text style={[styles.pickerItemText, { color: colors.textPrimary }]}>
                      {type.name}
                    </Text>
                    {form.type_id === type.id.toString() && (
                      <Ionicons name="checkmark" size={20} color={colors.primary} />
                    )}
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
  header: {
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
  },
  count: {
    fontSize: 12,
    marginTop: 2,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  listContent: {
    paddingBottom: 24,
    gap: 8,
  },
  emptyScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    justifyContent: 'space-between',
  },
  subject: {
    fontSize: 14,
    fontWeight: '600',
  },
  meta: {
    fontSize: 12,
    marginTop: 4,
  },
  deleteButton: {
    padding: 4,
  },
  addButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#4f46e5',
  },
  addButtonText: {
    color: '#f9fafb',
    fontSize: 13,
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    width: 320,
    maxHeight: '90%',
    borderRadius: 20,
    backgroundColor: '#020617',
    padding: 16,
    borderWidth: 1,
    borderColor: '#111827',
  },
  modalTitle: {
    color: '#f9fafb',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  modalScrollView: {
    maxHeight: 500,
  },
  modalField: {
    marginBottom: 10,
  },
  modalLabel: {
    color: '#9ca3af',
    fontSize: 12,
    marginBottom: 4,
  },
  modalInput: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1f2937',
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: '#f9fafb',
    fontSize: 13,
    backgroundColor: '#020617',
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  dropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 10,
  },
  dropdownText: {
    flex: 1,
    fontSize: 13,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 8,
    gap: 8,
  },
  modalButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  modalButtonSecondary: {
    backgroundColor: '#020617',
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  modalButtonSecondaryText: {
    color: '#e5e7eb',
    fontSize: 13,
  },
  modalButtonPrimary: {
    backgroundColor: '#4f46e5',
  },
  modalButtonPrimaryText: {
    color: '#f9fafb',
    fontSize: 13,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 14,
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.85)',
    justifyContent: 'flex-end',
  },
  pickerContainer: {
    backgroundColor: '#020617',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    borderColor: '#111827',
    maxHeight: '70%',
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1f2937',
  },
  pickerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#f9fafb',
  },
  pickerList: {
    maxHeight: 400,
  },
  pickerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  pickerItemSelected: {
    backgroundColor: 'rgba(79, 70, 229, 0.1)',
  },
  pickerItemText: {
    fontSize: 15,
    color: '#f9fafb',
  },
  pickerEmpty: {
    padding: 40,
    alignItems: 'center',
  },
  pickerEmptyText: {
    fontSize: 14,
    color: '#9ca3af',
  },
});

