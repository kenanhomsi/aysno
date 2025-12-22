import React, { useState, useCallback, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Modal, TextInput, TouchableOpacity, Pressable, ActivityIndicator, Alert, TextStyle, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import ScreenShell from '../../components/ScreenShell';
import FadeInUp from '../../components/FadeInUp';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../state/ThemeContext';
import { useOpportunities } from '../../hooks/useOpportunities';
import { useCompanies } from '../../hooks/useCompanies';
import { useContacts } from '../../hooks/useContacts';
import { useAuth } from '../../hooks/useAuth';
import { Opportunity } from '../../types/database';
import { useToast } from '../../context/ToastContext';
import { useConfirmDeleteWithUndo } from '../../hooks/useConfirmDeleteWithUndo';
import DatePickerField from '../../components/DatePickerField';

export default function OpportunitiesScreen() {
  const { opportunities, stages, loading, refetch: refetchOpportunities, createOpportunity, updateOpportunity, deleteOpportunity } = useOpportunities();
  const { companies, refetch: refetchCompanies } = useCompanies();
  const { contacts, refetch: refetchContacts } = useContacts();
  const { user, appUser } = useAuth();
  const { showError } = useToast();
  const { confirmDeleteWithUndo } = useConfirmDeleteWithUndo();
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [companyPickerVisible, setCompanyPickerVisible] = useState(false);
  const [contactPickerVisible, setContactPickerVisible] = useState(false);
  const [stagePickerVisible, setStagePickerVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [form, setForm] = useState({
    name: '',
    company_id: '',
    primary_contact_id: '',
    stage_id: '',
    amount: '',
    probability: '',
    expected_close_date: '',
    lost_reason: '',
  });

  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const isRTL = i18n.language === 'ar';
  const baseTextDirection: TextStyle = { writingDirection: isRTL ? 'rtl' : 'ltr' };
  const startTextAlign: TextStyle = { ...baseTextDirection, textAlign: isRTL ? 'right' : 'left' };
  const endTextAlign: TextStyle = { ...baseTextDirection, textAlign: isRTL ? 'left' : 'right' };
  const isAdmin = appUser?.role === 'admin' || appUser?.role === 'super-admin';

  // Stabilize refetch callback to avoid repeated runs on re-render
  const refetchCompaniesRef = useRef(refetchCompanies);

  useEffect(() => {
    refetchCompaniesRef.current = refetchCompanies;
  }, [refetchCompanies]);

  useFocusEffect(
    useCallback(() => {
      refetchCompaniesRef.current?.();
    }, [])
  );

  const getCompanyName = (companyId: string) => {
    const company = companies.find((c) => c.id === companyId);
    return company?.name || '';
  };

  const getSelectedCompanyName = () => {
    if (!form.company_id) return '';
    return getCompanyName(form.company_id);
  };

  const handleSelectCompany = (companyId: string) => {
    setForm((f) => ({ ...f, company_id: companyId, primary_contact_id: '' })); // Reset contact when company changes
    setCompanyPickerVisible(false);
  };

  const getContactName = (contactId: string) => {
    const contact = contacts.find((c) => c.id === contactId);
    if (!contact) return '';
    return `${contact.first_name} ${contact.last_name || ''}`.trim();
  };

  const getSelectedContactName = () => {
    if (!form.primary_contact_id) return '';
    return getContactName(form.primary_contact_id);
  };

  const handleSelectContact = (contactId: string) => {
    setForm((f) => ({ ...f, primary_contact_id: contactId }));
    setContactPickerVisible(false);
  };

  // Filter contacts by selected company
  const getFilteredContacts = () => {
    if (!form.company_id) return [];
    return contacts.filter((c) => c.company_id === form.company_id);
  };

  const getStageName = (stageId: number) => {
    const stage = stages.find((s) => s.id === stageId);
    return stage?.name || '';
  };

  const getSelectedStageName = () => {
    if (!form.stage_id) return '';
    const stageId = parseInt(form.stage_id);
    return getStageName(stageId);
  };

  const handleSelectStage = (stageId: number) => {
    setForm((f) => ({ ...f, stage_id: stageId.toString() }));
    setStagePickerVisible(false);
  };

  const openAdd = () => {
    setEditingId(null);
    setForm({ name: '', company_id: '', primary_contact_id: '', stage_id: '', amount: '', probability: '', expected_close_date: '', lost_reason: '' });
    setModalVisible(true);
  };

  const openEdit = (opp: Opportunity) => {
    setEditingId(opp.id);
    setForm({
      name: opp.name,
      company_id: opp.company_id || '',
      primary_contact_id: opp.primary_contact_id || '',
      stage_id: opp.stage_id?.toString() || '1',
      amount: opp.amount?.toString() || '',
      probability: opp.probability?.toString() || '',
      expected_close_date: opp.expected_close_date || '',
      lost_reason: opp.lost_reason || '',
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      Alert.alert(
        t('common.error') || 'Error',
        t('opportunities.validation.nameRequired') || 'Opportunity name is required'
      );
      return;
    }

    if (!form.company_id.trim()) {
      Alert.alert(
        t('common.error') || 'Error',
        t('opportunities.validation.companyRequired') || 'Company is required'
      );
      return;
    }

    setSaving(true);
    try {
      const data = {
        name: form.name,
        company_id: form.company_id,
        primary_contact_id: form.primary_contact_id || null,
        stage_id: parseInt(form.stage_id) || 1,
        amount: form.amount ? parseFloat(form.amount) : null,
        probability: form.probability ? parseInt(form.probability) : null,
        expected_close_date: form.expected_close_date || null,
        lost_reason: form.lost_reason || null,
        status: 'open',
        owner_id: user?.id || null,
      };

      if (editingId) {
        const { error } = await updateOpportunity(editingId, data);
        if (error) {
          showError(error.message || 'Failed to update opportunity');
        } else {
          setModalVisible(false);
        }
      } else {
        const { error } = await createOpportunity(data);
        if (error) {
          showError(error.message || 'Failed to create opportunity');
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

  const handleDelete = (opportunity: Opportunity) => {
    if (!isAdmin) {
      showError(t('common.notAuthorized') || 'Only administrators can delete items');
      return;
    }

    confirmDeleteWithUndo({
      confirmTitle: t('common.delete') || 'Delete',
      confirmMessage:
        t('opportunities.deleteConfirm') ||
        `Are you sure you want to delete ${opportunity.name}?`,
      cancelLabel: t('common.cancel') || 'Cancel',
      confirmLabel: t('common.delete') || 'Delete',
      successMessage: t('opportunities.deleted') || 'Opportunity deleted',
      undoSuccessMessage: t('opportunities.restored') || 'Opportunity restored',
      deleteAction: () => deleteOpportunity(opportunity.id),
      restoreAction: () =>
        createOpportunity({
          name: opportunity.name,
          company_id: opportunity.company_id,
          primary_contact_id: opportunity.primary_contact_id,
          stage_id: opportunity.stage_id,
          amount: opportunity.amount,
          probability: opportunity.probability,
          expected_close_date: opportunity.expected_close_date,
          lost_reason: opportunity.lost_reason,
          status: opportunity.status,
          owner_id: opportunity.owner_id || user?.id || null,
        }),
    });
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        refetchOpportunities(),
        refetchCompanies(),
        refetchContacts(),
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
            {t('opportunities.title')}
          </Text>
          <Text style={[styles.count, { color: colors.textMuted }, startTextAlign]}>
            {t('opportunities.countLabel', { count: opportunities.length })}
          </Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={openAdd}>
          <Text style={styles.addButtonText}>
            {t('opportunities.add')}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.tableHeader, isRTL && styles.rowReverse]}>
        <Text style={[styles.colHeader, { flex: 2 }, startTextAlign]}>
          {t('opportunities.table.name')}
        </Text>
        <Text style={[styles.colHeader, { flex: 2 }, startTextAlign]}>
          {t('opportunities.table.company')}
        </Text>
        <Text style={[styles.colHeader, { flex: 1 }, endTextAlign]}>
          {t('opportunities.table.amount')}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.listContent,
          (loading || opportunities.length === 0) && styles.emptyScrollContent,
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
        ) : opportunities.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              {t('opportunities.noOpportunities') || 'No opportunities yet'}
            </Text>
          </View>
        ) : (
          opportunities.map((o, index) => (
            <FadeInUp key={o.id} delay={60 * index}>
              <Pressable
                style={[
                  styles.card,
                  isRTL && styles.rowReverse,
                  { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                ]}
                onPress={() => openEdit(o)}
              >
                <View style={{ flex: 2, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                  <Text style={[styles.name, { color: colors.textPrimary }, startTextAlign]}>
                    {o.name}
                  </Text>
                  <Text style={[styles.meta, { color: colors.textMuted }, startTextAlign]}>
                    {getStageName(o.stage_id)}
                  </Text>
                </View>
                <View style={{ flex: 2, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                  <Text style={[styles.meta, { color: colors.textMuted }, startTextAlign]}>
                    {getCompanyName(o.company_id)}
                  </Text>
                </View>
                {/* <View
                  style={[
                    styles.actionCell,
                    { justifyContent: isRTL ? 'flex-start' : 'flex-end' },
                  ]}
                >
                  <Text style={[styles.amountBadge, { color: '#10b981' }, endTextAlign]}>
                    ${Number(o.amount || 0).toLocaleString()}
                  </Text>
                  {isAdmin && (
                    <TouchableOpacity onPress={() => handleDelete(o)} style={styles.iconButton}>
                      <Ionicons name="trash-outline" size={18} color="#ef4444" />
                    </TouchableOpacity>
                  )}
                </View> */}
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
                ? t('opportunities.modal.editTitle') || 'Edit Opportunity'
                : t('opportunities.modal.addTitle') || 'Add Opportunity'}
            </Text>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('opportunities.modal.name') || 'Name'}
              </Text>
              <TextInput
                style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                placeholder="Opportunity name"
                placeholderTextColor="#6b7280"
                value={form.name}
                onChangeText={(text) => setForm((f) => ({ ...f, name: text }))}
              />
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('opportunities.modal.company') || 'Company'}
              </Text>
              <TouchableOpacity
                style={[styles.modalInput, styles.dropdownButton, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                onPress={() => setCompanyPickerVisible(true)}
              >
                <Text style={[
                  styles.dropdownText,
                  { color: form.company_id ? colors.textPrimary : '#6b7280' }
                ]}>
                  {form.company_id ? getSelectedCompanyName() : (t('opportunities.modal.companyPlaceholder') || 'Select Company')}
                </Text>
                <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('opportunities.modal.contact') || 'Primary Contact'}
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
                      t('opportunities.modal.selectCompanyFirst') || 'Please select a company first'
                    );
                    return;
                  }
                  setContactPickerVisible(true);
                }}
              >
                <Text style={[
                  styles.dropdownText,
                  { color: form.primary_contact_id ? colors.textPrimary : '#6b7280' }
                ]}>
                  {!form.company_id
                    ? (t('opportunities.modal.selectCompanyFirst') || 'Select company first')
                    : form.primary_contact_id
                      ? getSelectedContactName()
                      : (t('opportunities.modal.contactPlaceholder') || 'Select Contact (Optional)')}
                </Text>
                <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('opportunities.modal.stage') || 'Stage'}
              </Text>
              <TouchableOpacity
                style={[styles.modalInput, styles.dropdownButton, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                onPress={() => setStagePickerVisible(true)}
              >
                <Text style={[
                  styles.dropdownText,
                  { color: form.stage_id ? colors.textPrimary : '#6b7280' }
                ]}>
                  {form.stage_id ? getSelectedStageName() : (t('opportunities.modal.stagePlaceholder') || 'Select Stage')}
                </Text>
                <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            {/* Amount field hidden as per requirements */}

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('opportunities.modal.probability') || 'Probability (%)'}
              </Text>
              <TextInput
                style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                placeholder="50"
                placeholderTextColor="#6b7280"
                value={form.probability}
                onChangeText={(text) => setForm((f) => ({ ...f, probability: text }))}
                keyboardType="numeric"
              />
            </View>

            <DatePickerField
              label={t('opportunities.modal.expectedCloseDate') || 'Expected Close Date'}
              value={form.expected_close_date}
              onChange={(date) => setForm((f) => ({ ...f, expected_close_date: date }))}
              placeholder="YYYY-MM-DD"
              colors={colors}
              containerStyle={styles.modalField}
              labelStyle={StyleSheet.flatten([styles.modalLabel, { color: colors.textMuted }])}
              inputStyle={styles.modalInput}
              textStyle={{ color: colors.textPrimary }}
              placeholderColor="#6b7280"
              startTextAlign={startTextAlign}
            />

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('opportunities.modal.lostReason') || 'Lost Reason (if lost)'}
              </Text>
              <TextInput
                style={[styles.modalInput, styles.textArea, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                placeholder={t('opportunities.modal.lostReasonPlaceholder') || 'Reason for loss'}
                placeholderTextColor="#6b7280"
                value={form.lost_reason}
                onChangeText={(text) => setForm((f) => ({ ...f, lost_reason: text }))}
                multiline
                numberOfLines={3}
              />
            </View>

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
                {t('opportunities.modal.company') || 'Select Company'}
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
                      {
                        borderBottomColor: colors.cardBorder
                      }
                    ]}
                    onPress={() => handleSelectCompany(company.id)}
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
                {t('opportunities.modal.contact') || 'Select Contact'}
              </Text>
              <TouchableOpacity onPress={() => setContactPickerVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.pickerList}>
              <TouchableOpacity
                style={[
                  styles.pickerItem,
                  !form.primary_contact_id && styles.pickerItemSelected,
                  { borderBottomColor: colors.cardBorder }
                ]}
                onPress={() => handleSelectContact('')}
              >
                <Text style={[styles.pickerItemText, { color: colors.textPrimary }]}>
                  {t('common.none') || 'None (Optional)'}
                </Text>
                {!form.primary_contact_id && (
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
                      form.primary_contact_id === contact.id && styles.pickerItemSelected,
                      {
                        borderBottomColor: colors.cardBorder
                      }
                    ]}
                    onPress={() => handleSelectContact(contact.id)}
                  >
                    <Text style={[styles.pickerItemText, { color: colors.textPrimary }]}>
                      {`${contact.first_name} ${contact.last_name || ''}`.trim()}
                      {contact.job_title && ` - ${contact.job_title}`}
                    </Text>
                    {form.primary_contact_id === contact.id && (
                      <Ionicons name="checkmark" size={20} color={colors.primary} />
                    )}
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Stage Picker Modal */}
      <Modal
        transparent
        visible={stagePickerVisible}
        animationType="slide"
        onRequestClose={() => setStagePickerVisible(false)}
      >
        <View style={styles.pickerBackdrop}>
          <View style={[styles.pickerContainer, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <View style={styles.pickerHeader}>
              <Text style={[styles.pickerTitle, { color: colors.textPrimary }]}>
                {t('opportunities.modal.stage') || 'Select Stage'}
              </Text>
              <TouchableOpacity onPress={() => setStagePickerVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.pickerList}>
              {stages.length === 0 ? (
                <View style={styles.pickerEmpty}>
                  <Text style={[styles.pickerEmptyText, { color: colors.textMuted }]}>
                    {t('settings.noStages') || 'No stages available'}
                  </Text>
                </View>
              ) : (
                stages.map((stage) => (
                  <TouchableOpacity
                    key={stage.id}
                    style={[
                      styles.pickerItem,
                      form.stage_id === stage.id.toString() && styles.pickerItemSelected,
                      {
                        borderBottomColor: colors.cardBorder
                      }
                    ]}
                    onPress={() => handleSelectStage(stage.id)}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.pickerItemText, { color: colors.textPrimary }]}>
                        {stage.name}
                      </Text>
                      <Text style={[styles.pickerItemMeta, { color: colors.textMuted }]}>
                        {t('settings.order')}: {stage.order_index} | {stage.is_closed ? t('settings.closed') : t('settings.open')} | {stage.is_won ? t('settings.won') : t('settings.notWon')}
                      </Text>
                    </View>
                    {form.stage_id === stage.id.toString() && (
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
  tableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  colHeader: {
    color: '#6b7280',
    fontSize: 12,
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
  },
  name: {
    fontSize: 14,
    fontWeight: '600',
  },
  meta: {
    fontSize: 12,
  },
  amountBadge: {
    fontSize: 12,
    fontWeight: '600',
  },
  actionCell: {
    flex: 1,
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    padding: 6,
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
  modalHint: {
    fontSize: 10,
    marginTop: 4,
    fontStyle: 'italic',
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
  pickerItemMeta: {
    fontSize: 12,
    marginTop: 4,
    color: '#9ca3af',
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
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
});

