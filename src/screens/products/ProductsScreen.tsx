import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Modal, TextInput, TouchableOpacity, Pressable, ActivityIndicator, Alert, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenShell from '../../components/ScreenShell';
import FadeInUp from '../../components/FadeInUp';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../state/ThemeContext';
import { useProducts } from '../../hooks/useProducts';
import { Product } from '../../types/database';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { useConfirmDeleteWithUndo } from '../../hooks/useConfirmDeleteWithUndo';

export default function ProductsScreen() {
  const { products, categories, loading, refetch, createProduct, updateProduct, deleteProduct } = useProducts();
  const { appUser } = useAuth();
  const { showError } = useToast();
  const { confirmDeleteWithUndo } = useConfirmDeleteWithUndo();
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [categoryPickerVisible, setCategoryPickerVisible] = useState(false);
  const [currencyPickerVisible, setCurrencyPickerVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [form, setForm] = useState({
    name: '',
    sku: '',
    category_id: '',
    base_price: '',
    currency: 'USD',
  });

  const { t } = useTranslation();
  const { colors } = useTheme();
  const currencyOptions = ['SAR', 'USD'];

  const getCategoryName = (categoryId: number | null) => {
    if (!categoryId) return '';
    const category = categories.find((c) => c.id === categoryId);
    return category?.name || '';
  };

  const getSelectedCategoryName = () => {
    if (!form.category_id) return '';
    const catId = parseInt(form.category_id);
    return getCategoryName(catId);
  };

  const handleSelectCategory = (categoryId: number | null) => {
    setForm((f) => ({ ...f, category_id: categoryId ? categoryId.toString() : '' }));
    setCategoryPickerVisible(false);
  };

  const openAdd = () => {
    setEditingId(null);
    setForm({ name: '', sku: '', category_id: '', base_price: '', currency: 'USD' });
    setModalVisible(true);
  };

  const openEdit = (product: Product) => {
    setEditingId(product.id);
    setForm({
      name: product.name,
      sku: product.sku || '',
      category_id: product.category_id?.toString() || '',
      base_price: product.base_price?.toString() || '',
      currency: product.currency || 'USD',
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      Alert.alert(t('common.error') || 'Error', t('products.nameRequired') || 'Product name is required');
      return;
    }

    setSaving(true);
    try {
      const data = {
        name: form.name.trim(),
        sku: form.sku?.trim() || null,
        category_id: form.category_id ? parseInt(form.category_id) : null,
        base_price: form.base_price ? parseFloat(form.base_price) : null,
        currency: form.currency || 'USD',
        is_active: true,
      };

      if (editingId) {
        const { error } = await updateProduct(editingId, data);
        if (error) {
          showError(error.message || 'Failed to update product');
        } else {
          setModalVisible(false);
        }
      } else {
        const { error } = await createProduct(data);
        if (error) {
          showError(error.message || 'Failed to create product');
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

  const handleDelete = (product: Product) => {
    if (appUser?.role !== 'admin') return;

    confirmDeleteWithUndo({
      confirmTitle: t('common.delete') || 'Delete',
      confirmMessage:
        t('products.deleteConfirm') ||
        `Are you sure you want to delete ${product.name}?`,
      cancelLabel: t('common.cancel') || 'Cancel',
      confirmLabel: t('common.delete') || 'Delete',
      successMessage: t('products.deleted') || 'Product deleted',
      undoSuccessMessage: t('products.restored') || 'Product restored',
      deleteAction: () => deleteProduct(product.id),
      restoreAction: () =>
        createProduct({
          name: product.name,
          sku: product.sku,
          category_id: product.category_id,
          base_price: product.base_price,
          currency: product.currency,
          is_active: product.is_active,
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
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            {t('products.title')}
          </Text>
          <Text style={[styles.count, { color: colors.textMuted }]}>
            {t('products.countLabel', { count: products.length })}
          </Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={openAdd}>
          <Text style={styles.addButtonText}>
            {t('products.add')}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tableHeader}>
        <Text style={[styles.colHeader, { flex: 2 }]}>
          {t('products.table.name')}
        </Text>
        <Text style={[styles.colHeader, { flex: 1 }]}>
          {t('products.table.category')}
        </Text>
        <Text style={[styles.colHeader, { flex: 1, textAlign: 'right' }]}>
          {t('products.table.price')}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.listContent,
          (loading || products.length === 0) && styles.emptyScrollContent,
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
        ) : products.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              {t('products.noProducts') || 'No products yet'}
            </Text>
          </View>
        ) : (
          products.map((p, index) => (
            <FadeInUp key={p.id} delay={60 * index}>
              <Pressable
                style={[
                  styles.card,
                  { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                ]}
                onPress={() => openEdit(p)}
              >
                <View style={{ flex: 2 }}>
                  <Text style={[styles.name, { color: colors.textPrimary, textAlign: 'left' }]}>
                    {p.name}
                  </Text>
                  {p.sku && (
                    <Text style={[styles.meta, { color: colors.textMuted }]}>
                      Description: {p.sku}
                    </Text>
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.meta, { color: colors.textMuted }]}>
                    {getCategoryName(p.category_id) || '-'}
                  </Text>
                </View>
                <View style={styles.priceWrapper}>
                  <Text style={[styles.priceBadge, { color: '#10b981' }]}>
                    {p.base_price
                      ? `${p.currency} ${Number(p.base_price).toLocaleString()}`
                      : '-'}
                  </Text>
                  {appUser?.role === 'admin' && (
                    <TouchableOpacity onPress={() => handleDelete(p)} style={styles.deleteButton}>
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
                ? t('products.modal.editTitle')
                : t('products.modal.addTitle')}
            </Text>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('products.modal.name')}
              </Text>
              <TextInput
                style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                placeholder={t('products.modal.namePlaceholder')}
                placeholderTextColor="#6b7280"
                value={form.name}
                onChangeText={(text) => setForm((f) => ({ ...f, name: text }))}
              />
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('products.modal.sku')}
              </Text>
              <TextInput
                style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                placeholder={t('products.modal.skuPlaceholder')}
                placeholderTextColor="#6b7280"
                value={form.sku}
                onChangeText={(text) => setForm((f) => ({ ...f, sku: text }))}
              />
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('products.modal.category')}
              </Text>
              <TouchableOpacity
                style={[styles.modalInput, styles.dropdownButton, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                onPress={() => setCategoryPickerVisible(true)}
              >
                <Text style={[
                  styles.dropdownText,
                  { color: form.category_id ? colors.textPrimary : '#6b7280' }
                ]}>
                  {form.category_id ? getSelectedCategoryName() : (t('products.modal.categoryPlaceholder') || 'Select Category (Optional)')}
                </Text>
                <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('products.modal.price')}
              </Text>
              <TextInput
                style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                placeholder={t('products.modal.pricePlaceholder')}
                placeholderTextColor="#6b7280"
                value={form.base_price}
                onChangeText={(text) => setForm((f) => ({ ...f, base_price: text }))}
                keyboardType="decimal-pad"
              />
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('products.modal.currency')}
              </Text>
              <TouchableOpacity
                style={[
                  styles.modalInput,
                  styles.dropdownButton,
                  { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                ]}
                onPress={() => setCurrencyPickerVisible(true)}
              >
                <Text
                  style={[
                    styles.dropdownText,
                    { color: form.currency ? colors.textPrimary : '#6b7280' },
                  ]}
                >
                  {form.currency || 'USD'}
                </Text>
                <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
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

      {/* Currency Picker Modal */}
      <Modal
        transparent
        visible={currencyPickerVisible}
        animationType="slide"
        onRequestClose={() => setCurrencyPickerVisible(false)}
      >
        <View style={styles.pickerBackdrop}>
          <View
            style={[
              styles.pickerContainer,
              { backgroundColor: colors.surface, borderColor: colors.cardBorder },
            ]}
          >
            <View style={styles.pickerHeader}>
              <Text style={[styles.pickerTitle, { color: colors.textPrimary }]}>
                {t('products.modal.currency') || 'Select Currency'}
              </Text>
              <TouchableOpacity onPress={() => setCurrencyPickerVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.pickerList}>
              {currencyOptions.map((currency) => (
                <TouchableOpacity
                  key={currency}
                  style={[
                    styles.pickerItem,
                    form.currency === currency && styles.pickerItemSelected,
                    { borderBottomColor: colors.cardBorder },
                  ]}
                  onPress={() => {
                    setForm((f) => ({ ...f, currency }));
                    setCurrencyPickerVisible(false);
                  }}
                >
                  <Text style={[styles.pickerItemText, { color: colors.textPrimary }]}>
                    {currency}
                  </Text>
                  {form.currency === currency && (
                    <Ionicons name="checkmark" size={20} color={colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Category Picker Modal */}
      <Modal
        transparent
        visible={categoryPickerVisible}
        animationType="slide"
        onRequestClose={() => setCategoryPickerVisible(false)}
      >
        <View style={styles.pickerBackdrop}>
          <View style={[styles.pickerContainer, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <View style={styles.pickerHeader}>
              <Text style={[styles.pickerTitle, { color: colors.textPrimary }]}>
                {t('products.modal.category') || 'Select Category'}
              </Text>
              <TouchableOpacity onPress={() => setCategoryPickerVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.pickerList}>
              <TouchableOpacity
                style={[
                  styles.pickerItem,
                  !form.category_id && styles.pickerItemSelected,
                  { borderBottomColor: colors.cardBorder }
                ]}
                onPress={() => handleSelectCategory(null)}
              >
                <Text style={[styles.pickerItemText, { color: colors.textPrimary }]}>
                  {t('common.none') || 'None (Optional)'}
                </Text>
                {!form.category_id && (
                  <Ionicons name="checkmark" size={20} color={colors.primary} />
                )}
              </TouchableOpacity>
              {categories.map((category) => (
                <TouchableOpacity
                  key={category.id}
                  style={[
                    styles.pickerItem,
                    form.category_id === category.id.toString() && styles.pickerItemSelected,
                    {
                      borderBottomColor: colors.cardBorder
                    }
                  ]}
                  onPress={() => handleSelectCategory(category.id)}
                >
                  <Text style={[styles.pickerItemText, { color: colors.textPrimary }]}>
                    {category.name}
                  </Text>
                  {form.category_id === category.id.toString() && (
                    <Ionicons name="checkmark" size={20} color={colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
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
  priceBadge: {
    fontSize: 12,
    fontWeight: '600',
  },
  deleteButton: {
    padding: 4,
  },
  priceWrapper: {
    flex: 1,
    alignItems: 'flex-end',
    flexDirection: 'row',
    justifyContent: 'flex-end',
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
});




