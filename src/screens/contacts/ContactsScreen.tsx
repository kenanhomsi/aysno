import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Modal, TextInput, TouchableOpacity, Pressable, ActivityIndicator, Alert, TextStyle, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenShell from '../../components/ScreenShell';
import FadeInUp from '../../components/FadeInUp';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../state/ThemeContext';
import { useContacts } from '../../hooks/useContacts';
import { useCompanies } from '../../hooks/useCompanies';
import { useAuth } from '../../hooks/useAuth';
import { Contact } from '../../types/database';
import { useToast } from '../../context/ToastContext';
import { useConfirmDeleteWithUndo } from '../../hooks/useConfirmDeleteWithUndo';

export default function ContactsScreen() {
  const { contacts, loading, refetch: refetchContacts, createContact, updateContact, deleteContact } = useContacts();
  const { companies, refetch: refetchCompanies } = useCompanies();
  const { user, appUser } = useAuth();
  const { showError } = useToast();
  const { confirmDeleteWithUndo } = useConfirmDeleteWithUndo();
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [companyPickerVisible, setCompanyPickerVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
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
  const { colors } = useTheme();
  const isRTL = i18n.language === 'ar';
  const baseTextDirection: TextStyle = { writingDirection: isRTL ? 'rtl' : 'ltr' };
  const startTextAlign: TextStyle = { ...baseTextDirection, textAlign: isRTL ? 'right' : 'left' };
  const endTextAlign: TextStyle = { ...baseTextDirection, textAlign: isRTL ? 'left' : 'right' };
  const isAdmin = appUser?.role === 'admin' || appUser?.role === 'super-admin';

  const openAdd = () => {
    setEditingId(null);
    setForm({ first_name: '', last_name: '', company_id: '', job_title: '', email: '', phone: '', mobile: '', whatsapp: '', is_decision_maker: false });
    setModalVisible(true);
  };

  const openEdit = (contact: Contact) => {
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
    setModalVisible(true);
  };

  const getCompanyName = (companyId: string) => {
    const company = companies.find((c) => c.id === companyId);
    return company?.name || '';
  };

  const getSelectedCompanyName = () => {
    if (!form.company_id) return '';
    return getCompanyName(form.company_id);
  };

  const handleSelectCompany = (companyId: string) => {
    setForm((f) => ({ ...f, company_id: companyId }));
    setCompanyPickerVisible(false);
  };

  const handleSave = async () => {
    if (!form.first_name.trim()) {
      Alert.alert(t('common.error') || 'Error', t('contacts.nameRequired') || 'First name is required');
      return;
    }

    if (!form.company_id.trim()) {
      Alert.alert(
        t('common.error') || 'Error',
        t('contacts.companyRequired') || 'Company is required'
      );
      return;
    }

    setSaving(true);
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

      if (editingId) {
        const { error } = await updateContact(editingId, contactData);
        if (error) {
          showError(error.message || 'Failed to update contact');
        } else {
          setModalVisible(false);
        }
      } else {
        const { error } = await createContact({
          ...contactData,
          owner_id: user?.id || null,
        });
        if (error) {
          showError(error.message || 'Failed to create contact');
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

  const handleDelete = (contact: Contact) => {
    if (!isAdmin) {
      showError(t('common.notAuthorized') || 'Only administrators can delete items');
      return;
    }

    confirmDeleteWithUndo({
      confirmTitle: t('common.delete') || 'Delete',
      confirmMessage:
        t('contacts.deleteConfirm') ||
        `Are you sure you want to delete ${contact.first_name}?`,
      cancelLabel: t('common.cancel') || 'Cancel',
      confirmLabel: t('common.delete') || 'Delete',
      successMessage: t('contacts.deleted') || 'Contact deleted',
      undoSuccessMessage: t('contacts.restored') || 'Contact restored',
      deleteAction: () => deleteContact(contact.id),
      restoreAction: () =>
        createContact({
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
        }),
    });
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([refetchContacts(), refetchCompanies()]);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <ScreenShell>
      <View style={[styles.header, isRTL && styles.rowReverse]}>
        <View>
          <Text style={[styles.title, { color: colors.textPrimary }, startTextAlign]}>
            {t('contacts.title')}
          </Text>
          <Text style={[styles.count, { color: colors.textMuted }, startTextAlign]}>
            {t('contacts.countLabel', { count: contacts.length })}
          </Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={openAdd}>
          <Text style={styles.addButtonText}>
            {t('contacts.add')}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.tableHeader, isRTL && styles.rowReverse]}>
        <Text style={[styles.colHeader, startTextAlign]}>
          {t('contacts.table.name')}
        </Text>
        <Text style={[styles.colHeader, startTextAlign]}>
          {t('contacts.table.company')}
        </Text>
        <Text style={[styles.colHeader, endTextAlign]}>
          {t('contacts.table.role')}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.listContent,
          (loading || contacts.length === 0) && styles.emptyScrollContent,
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
        ) : contacts.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              {t('contacts.noContacts') || 'No contacts yet'}
            </Text>
          </View>
        ) : (
          contacts.map((c, index) => (
            <FadeInUp key={c.id} delay={60 * index}>
              <Pressable
                style={[
                  styles.card,
                  isRTL && styles.rowReverse,
                  { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                ]}
                onPress={() => openEdit(c)}
              >
                <View style={{ flex: 2, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                  <Text style={[styles.name, { color: colors.textPrimary }, startTextAlign]}>
                    {`${c.first_name} ${c.last_name || ''}`.trim()}
                  </Text>
                  <Text style={[styles.meta, { color: colors.textMuted }, startTextAlign]}>
                    {c.job_title || '-'}
                  </Text>
                </View>
                <View style={{ flex: 2, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                  <Text style={[styles.meta, { color: colors.textMuted }, startTextAlign]}>
                    {getCompanyName(c.company_id)}
                  </Text>
                </View>
                <View
                  style={[
                    styles.actionRow,
                    { justifyContent: isRTL ? 'flex-start' : 'flex-end' },
                  ]}
                >
                  <Text style={[styles.statusBadge, { color: '#22c55e' }, endTextAlign]}>
                    {t('contacts.badge.contact') || 'Contact'}
                  </Text>
                  {isAdmin && (
                    <TouchableOpacity onPress={() => handleDelete(c)} style={styles.iconButton}>
                      <Ionicons name="trash-outline" size={18} color="#ef4444" />
                    </TouchableOpacity>
                  )}
                </View>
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
                ? t('contacts.modal.editTitle')
                : t('contacts.modal.addTitle')}
            </Text>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('contacts.modal.firstName') || 'First Name'}
              </Text>
              <TextInput
                style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                placeholder={t('contacts.modal.firstNamePlaceholder') || 'First name'}
                placeholderTextColor="#6b7280"
                value={form.first_name}
                onChangeText={(text) => setForm((f) => ({ ...f, first_name: text }))}
              />
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('contacts.modal.lastName') || 'Last Name'}
              </Text>
              <TextInput
                style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                placeholder={t('contacts.modal.lastNamePlaceholder') || 'Last name'}
                placeholderTextColor="#6b7280"
                value={form.last_name}
                onChangeText={(text) => setForm((f) => ({ ...f, last_name: text }))}
              />
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('contacts.modal.company')}
              </Text>
              <TouchableOpacity
                style={[styles.modalInput, styles.dropdownButton, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                onPress={() => setCompanyPickerVisible(true)}
              >
                <Text style={[
                  styles.dropdownText,
                  { color: form.company_id ? colors.textPrimary : '#6b7280' }
                ]}>
                  {form.company_id ? getSelectedCompanyName() : (t('contacts.modal.companyPlaceholder') || 'Select Company')}
                </Text>
                <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('contacts.modal.jobTitle')}
              </Text>
              <TextInput
                style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                placeholder={t('contacts.modal.jobTitlePlaceholder')}
                placeholderTextColor="#6b7280"
                value={form.job_title}
                onChangeText={(text) => setForm((f) => ({ ...f, job_title: text }))}
              />
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('contacts.modal.email') || 'Email'}
              </Text>
              <TextInput
                style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                placeholder={t('contacts.modal.emailPlaceholder') || 'Email'}
                placeholderTextColor="#6b7280"
                value={form.email}
                onChangeText={(text) => setForm((f) => ({ ...f, email: text }))}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('contacts.modal.phone') || 'Phone'}
              </Text>
              <TextInput
                style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                placeholder={t('contacts.modal.phonePlaceholder') || 'Phone'}
                placeholderTextColor="#6b7280"
                value={form.phone}
                onChangeText={(text) => setForm((f) => ({ ...f, phone: text }))}
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('contacts.modal.mobile') || 'Mobile'}
              </Text>
              <TextInput
                style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                placeholder={t('contacts.modal.mobilePlaceholder') || 'Mobile'}
                placeholderTextColor="#6b7280"
                value={form.mobile}
                onChangeText={(text) => setForm((f) => ({ ...f, mobile: text }))}
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('contacts.modal.whatsapp') || 'WhatsApp'}
              </Text>
              <TextInput
                style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                placeholder={t('contacts.modal.whatsappPlaceholder') || 'WhatsApp'}
                placeholderTextColor="#6b7280"
                value={form.whatsapp}
                onChangeText={(text) => setForm((f) => ({ ...f, whatsapp: text }))}
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.modalField}>
              <TouchableOpacity
                style={[styles.checkboxContainer, { borderColor: colors.cardBorder }]}
                onPress={() => setForm((f) => ({ ...f, is_decision_maker: !f.is_decision_maker }))}
              >
                <View style={[
                  styles.checkbox,
                  form.is_decision_maker && { backgroundColor: colors.primary, borderColor: colors.primary }
                ]}>
                  {form.is_decision_maker && (
                    <Text style={styles.checkmark}>✓</Text>
                  )}
                </View>
                <Text style={[styles.checkboxLabel, { color: colors.textPrimary }]}>
                  {t('contacts.modal.isDecisionMaker') || 'Is Decision Maker'}
                </Text>
              </TouchableOpacity>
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
                {t('contacts.modal.company') || 'Select Company'}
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
  statusBadge: {
    color: '#22c55e',
    fontSize: 12,
    fontWeight: '600',
  },
  actionRow: {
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
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    backgroundColor: '#020617',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: '#1f2937',
    borderRadius: 6,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmark: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  checkboxLabel: {
    fontSize: 13,
    flex: 1,
  },
});

