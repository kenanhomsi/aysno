import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Modal, TextInput, TouchableOpacity, Pressable, ActivityIndicator, Alert, TextStyle, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenShell from '../../components/ScreenShell';
import FadeInUp from '../../components/FadeInUp';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../state/ThemeContext';
import { useCompanies } from '../../hooks/useCompanies';
import { useAuth } from '../../hooks/useAuth';
import { Company } from '../../types/database';
import { geocodeAddress, reverseGeocode } from '../../utils/geocoding';
import LocationPickerMap from '../../components/LocationPickerMap';
import { useToast } from '../../context/ToastContext';
import { useConfirmDeleteWithUndo } from '../../hooks/useConfirmDeleteWithUndo';

export default function CompaniesScreen() {
  const { companies, loading, refetch, createCompany, updateCompany, deleteCompany } = useCompanies();
  const { user, appUser } = useAuth();
  const { showError } = useToast();
  const { confirmDeleteWithUndo } = useConfirmDeleteWithUndo();
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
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
  const { colors } = useTheme();
  const isRTL = i18n.language === 'ar';
  const baseTextDirection: TextStyle = { writingDirection: isRTL ? 'rtl' : 'ltr' };
  const startTextAlign: TextStyle = { ...baseTextDirection, textAlign: isRTL ? 'right' : 'left' };
  const endTextAlign: TextStyle = { ...baseTextDirection, textAlign: isRTL ? 'left' : 'right' };
  const isAdmin = appUser?.role === 'admin' || appUser?.role === 'super-admin';
  const sizeOptions = ['large', 'medium', 'small'];

  const openAdd = () => {
    setEditingId(null);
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

  const openEdit = (company: Company) => {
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
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      Alert.alert(t('common.error') || 'Error', t('companies.nameRequired') || 'Company name is required');
      return;
    }

    setSaving(true);
    try {
      // Use selected location from map if available, otherwise geocode address
      let latitude: number | null = form.latitude;
      let longitude: number | null = form.longitude;

      // If no location selected from map, try to geocode address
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
              console.log('Geocoded address:', geocodeResult);
            } else {
              console.warn('Could not geocode address:', form.address);
            }
          } catch (geocodeError) {
            console.error('Geocoding error:', geocodeError);
            // Continue without geocoding - don't block save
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

      if (editingId) {
        const { data, error } = await updateCompany(editingId, companyData);
        if (error) {
          console.error('Update company error:', error);
          showError(error.message || 'Failed to update company');
        } else {
          setModalVisible(false);
          setForm({ name: '', industry: '', size_label: '', country: '', website: '', phone: '', email: '', city: '', address: '', status: 'prospect', source: '', latitude: null, longitude: null });
        }
      } else {
        const createData = {
          ...companyData,
          owner_id: user?.id || null,
        };
        console.log('Creating company with data:', createData);
        const { data, error } = await createCompany(createData);
        if (error) {
          console.error('Create company error:', error);
          showError(error.message || 'Failed to create company');
        } else {
          console.log('Company created successfully:', data);
          setModalVisible(false);
          setForm({ name: '', industry: '', size_label: '', country: '', website: '', phone: '', email: '', city: '', address: '', status: 'prospect', source: '', latitude: null, longitude: null });
        }
      }
    } catch (error: any) {
      console.error('Unexpected error in handleSave:', error);
      showError(error?.message || 'An unexpected error occurred');
    } finally {
      setSaving(false);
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
      deleteAction: () => deleteCompany(company.id),
      restoreAction: () =>
        createCompany({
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
        }),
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

  return (
    <ScreenShell>
      <View style={[styles.header, isRTL && styles.rowReverse]}>
        <View>
          <Text style={[styles.title, { color: colors.textPrimary }, startTextAlign]}>
            {t('companies.title')}
          </Text>
          <Text style={[styles.count, { color: colors.textMuted }, startTextAlign]}>
            {t('companies.countLabel', { count: companies.length })}
          </Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={openAdd}>
          <Text style={styles.addButtonText}>
            {t('companies.add')}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.tableHeader, isRTL && styles.rowReverse]}>
        <Text style={[styles.colHeader, { flex: 2 }, startTextAlign]}>
          {t('companies.table.name')}
        </Text>
        <Text style={[styles.colHeader, startTextAlign]}>
          {t('companies.table.industry')}
        </Text>
        <Text style={[styles.colHeader, endTextAlign]}>
          {t('companies.table.size')}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.listContent,
          (loading || companies.length === 0) && styles.emptyScrollContent,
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
        ) : companies.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              {t('companies.noCompanies') || 'No companies yet'}
            </Text>
          </View>
        ) : (
          companies.map((c, index) => (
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
                  <Text style={[styles.companyName, { color: colors.textPrimary }, startTextAlign]}>
                    {c.name}
                  </Text>
                  <Text style={[styles.companyMeta, { color: colors.textMuted }, startTextAlign]}>
                    {c.country || '-'}
                  </Text>
                </View>
                <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                  <Text style={[styles.companyMeta, { color: colors.textMuted }, startTextAlign]}>
                    {c.industry || '-'}
                  </Text>
                </View>
                <View
                  style={[
                    styles.actionCell,
                    { justifyContent: isRTL ? 'flex-start' : 'flex-end' },
                  ]}
                >
                  <Text style={[styles.sizeBadge, endTextAlign]}>{c.size_label || '-'}</Text>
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
                ? t('companies.modal.editTitle')
                : t('companies.modal.addTitle')}
            </Text>

            <ScrollView style={styles.modalScrollView} showsVerticalScrollIndicator={false}>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('companies.modal.name')}
                </Text>
                <TextInput
                  style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                  placeholder={t('companies.modal.namePlaceholder')}
                  placeholderTextColor="#6b7280"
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
                          {
                            backgroundColor: isSelected ? colors.primary : colors.cardBg,
                            borderColor: colors.cardBorder,
                          },
                        ]}
                        onPress={() => setForm((f) => ({ ...f, size_label: option }))}
                      >
                        <Text
                          style={[
                            styles.segmentedOptionText,
                            { color: isSelected ? '#fff' : colors.textPrimary },
                          ]}
                        >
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
                  placeholderTextColor="#6b7280"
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
                  placeholderTextColor="#6b7280"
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
                  placeholderTextColor="#6b7280"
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

                    // Try to get address from coordinates (reverse geocoding)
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
                  <Text style={[styles.locationInfo, { color: colors.success }]}>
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
                  placeholderTextColor="#6b7280"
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
                  placeholderTextColor="#6b7280"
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
                  placeholderTextColor="#6b7280"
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
                  placeholderTextColor="#6b7280"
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
                  placeholderTextColor="#6b7280"
                  value={form.source}
                  onChangeText={(text) => setForm((f) => ({ ...f, source: text }))}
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
  companyName: {
    fontSize: 14,
    fontWeight: '600',
  },
  companyMeta: {
    fontSize: 12,
  },
  sizeBadge: {
    color: '#c4b5fd',
    fontSize: 12,
    fontWeight: '600',
  },
  iconButton: {
    padding: 6,
  },
  actionCell: {
    flex: 1,
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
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
  modalScrollView: {
    maxHeight: 400,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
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
  segmentedGroup: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 10,
    overflow: 'hidden',
  },
  segmentedOption: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRightWidth: 1,
  },
  segmentedOptionFirst: {
    borderTopLeftRadius: 10,
    borderBottomLeftRadius: 10,
  },
  segmentedOptionLast: {
    borderTopRightRadius: 10,
    borderBottomRightRadius: 10,
    borderRightWidth: 0,
  },
  segmentedOptionText: {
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
    fontSize: 11,
    marginTop: 2,
    marginBottom: 8,
  },
  locationInfo: {
    fontSize: 12,
    marginTop: 8,
    fontWeight: '600',
  },
});

