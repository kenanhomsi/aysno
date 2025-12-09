import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Modal, TextInput, TouchableOpacity, Pressable, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenShell from '../../components/ScreenShell';
import FadeInUp from '../../components/FadeInUp';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../state/ThemeContext';
import { useQuotes } from '../../hooks/useQuotes';
import { useCompanies } from '../../hooks/useCompanies';
import { useOpportunities } from '../../hooks/useOpportunities';
import { useProducts } from '../../hooks/useProducts';
import { useAuth } from '../../hooks/useAuth';
import { Quote, QuoteItem } from '../../types/database';

export default function QuotesScreen() {
  const { quotes, loading, createQuote, updateQuote, fetchQuoteItems, createQuoteItem, deleteQuoteItem } = useQuotes();
  const { companies } = useCompanies();
  const { opportunities } = useOpportunities();
  const { products } = useProducts();
  const { user } = useAuth();
  const [modalVisible, setModalVisible] = useState(false);
  const [itemsModalVisible, setItemsModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [quoteItems, setQuoteItems] = useState<QuoteItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [itemForm, setItemForm] = useState({
    product_id: '',
    description: '',
    quantity: '1',
    unit_price: '',
    discount_percent: '0',
  });
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [form, setForm] = useState({
    company_id: '',
    opportunity_id: '',
    total_amount: '',
    status: 'draft',
    quote_date: '',
    expiry_date: '',
    currency: 'USD',
  });

  const { t } = useTranslation();
  const { colors } = useTheme();

  const getCompanyName = (companyId: string) => {
    const company = companies.find((c) => c.id === companyId);
    return company?.name || '';
  };

  const getOpportunityName = (opportunityId: string | null) => {
    if (!opportunityId) return t('common.none') || 'No opportunity';
    const opp = opportunities.find((o) => o.id === opportunityId);
    return opp?.name || t('common.none') || 'No opportunity';
  };

  const getProductName = (productId: string | null) => {
    if (!productId) return '';
    const product = products.find((p) => p.id === productId);
    return product?.name || '';
  };

  const loadQuoteItems = async (quoteId: string) => {
    setLoadingItems(true);
    try {
      const items = await fetchQuoteItems(quoteId);
      setQuoteItems(items);
    } catch (error) {
      console.error('Error loading quote items:', error);
    } finally {
      setLoadingItems(false);
    }
  };

  const openItemsModal = (quote: Quote) => {
    setEditingId(quote.id);
    loadQuoteItems(quote.id);
    setItemsModalVisible(true);
  };

  const handleSaveItem = async () => {
    if (!editingId) return;
    if (!itemForm.unit_price) {
      Alert.alert(
        t('common.error') || 'Error',
        t('quotes.itemUnitPrice') || 'Unit price is required'
      );
      return;
    }

    const quantity = parseFloat(itemForm.quantity) || 1;
    const unitPrice = parseFloat(itemForm.unit_price);
    const discount = parseFloat(itemForm.discount_percent) || 0;
    const lineTotal = quantity * unitPrice * (1 - discount / 100);

    const itemData: Omit<QuoteItem, 'id'> = {
      quote_id: editingId,
      product_id: itemForm.product_id || null,
      description: itemForm.description || null,
      quantity,
      unit_price: unitPrice,
      discount_percent: discount,
      line_total: lineTotal,
    };

    try {
      const { error } = await createQuoteItem(itemData);
      if (error) {
        Alert.alert(t('common.error') || 'Error', error.message || 'Failed to save item');
      } else {
        setItemForm({ product_id: '', description: '', quantity: '1', unit_price: '', discount_percent: '0' });
        loadQuoteItems(editingId);
      }
    } catch (error: any) {
      Alert.alert(t('common.error') || 'Error', error.message || 'An error occurred');
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    Alert.alert(
      t('common.delete') || 'Delete',
      t('quotes.deleteItemConfirm') || 'Are you sure you want to delete this item?',
      [
        { text: t('common.cancel') || 'Cancel', style: 'cancel' },
        {
          text: t('common.delete') || 'Delete',
          style: 'destructive',
          onPress: async () => {
            const { error } = await deleteQuoteItem(itemId);
            if (error) {
              Alert.alert(t('common.error') || 'Error', error.message || 'Failed to delete item');
            } else {
              if (editingId) loadQuoteItems(editingId);
            }
          },
        },
      ]
    );
  };

  const openAdd = () => {
    setEditingId(null);
    const today = new Date().toISOString().split('T')[0];
    setForm({ company_id: '', opportunity_id: '', total_amount: '', status: 'draft', quote_date: today, expiry_date: '', currency: 'USD' });
    setModalVisible(true);
  };

  const openEdit = (quote: Quote) => {
    setEditingId(quote.id);
    setForm({
      company_id: quote.company_id || '',
      opportunity_id: quote.opportunity_id || '',
      total_amount: quote.total_amount?.toString() || '',
      status: quote.status || 'draft',
      quote_date: quote.quote_date || '',
      expiry_date: quote.expiry_date || '',
      currency: quote.currency || 'USD',
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!form.company_id) {
      Alert.alert(
        t('common.error') || 'Error',
        t('contacts.companyRequired') || 'Company is required'
      );
      return;
    }

    setSaving(true);
    try {
      const data = {
        company_id: form.company_id,
        opportunity_id: form.opportunity_id || null,
        total_amount: form.total_amount ? parseFloat(form.total_amount) : 0,
        status: form.status,
        quote_date: form.quote_date || new Date().toISOString().split('T')[0],
        expiry_date: form.expiry_date || null,
        currency: form.currency || 'USD',
        created_by: user?.id || null,
      };

      if (editingId) {
        const { error } = await updateQuote(editingId, data);
        if (error) {
          Alert.alert(t('common.error') || 'Error', error.message || 'Failed to update quote');
        } else {
          setModalVisible(false);
        }
      } else {
        const { error } = await createQuote(data);
        if (error) {
          Alert.alert(t('common.error') || 'Error', error.message || 'Failed to create quote');
        } else {
          setModalVisible(false);
        }
      }
    } catch (error: any) {
      Alert.alert(t('common.error') || 'Error', error.message || 'An error occurred');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenShell>
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            {t('quotes.title')}
          </Text>
          <Text style={[styles.count, { color: colors.textMuted }]}>
            {t('quotes.countLabel', { count: quotes.length })}
          </Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={openAdd}>
          <Text style={styles.addButtonText}>
            {t('quotes.add')}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tableHeader}>
        <Text style={[styles.colHeader, { flex: 1.8 }]}>
          {t('quotes.table.company')}
        </Text>
        <Text style={[styles.colHeader, { flex: 1.5 }]}>
          {t('quotes.table.status')}
        </Text>
        <Text style={[styles.colHeader, { flex: 1, textAlign: 'right' }]}>
          {t('quotes.table.total')}
        </Text>
      </View>

      {loading ? (
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : quotes.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            {t('quotes.noQuotes') || 'No quotes yet'}
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.listContent}>
          {quotes.map((q, index) => (
            <FadeInUp key={q.id} delay={60 * index}>
              <Pressable
                style={[
                  styles.card,
                  { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                ]}
                onPress={() => openEdit(q)}
              >
                <View style={{ flex: 1.8 }}>
                  <Text style={[styles.name, { color: colors.textPrimary }]}>
                    {getCompanyName(q.company_id)}
                  </Text>
                  <Text style={[styles.meta, { color: colors.textMuted }]}>
                    {getOpportunityName(q.opportunity_id)}
                  </Text>
                </View>
                <View style={{ flex: 1.5 }}>
                  <Text
                    style={[
                      styles.statusBadge,
                      {
                        color:
                          q.status === 'accepted'
                            ? '#10b981'
                            : q.status === 'sent'
                            ? '#f59e0b'
                            : '#6b7280',
                      },
                    ]}
                  >
                    {q.status}
                  </Text>
                </View>
                <View style={{ flex: 1, alignItems: 'flex-end' }}>
                  <Text style={[styles.amountText, { color: colors.textPrimary }]}>
                    ${Number(q.total_amount || 0).toLocaleString()}
                  </Text>
                </View>
              </Pressable>
            </FadeInUp>
          ))}
        </ScrollView>
      )}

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
                ? t('quotes.modal.editTitle') || 'Edit Quote'
                : t('quotes.modal.addTitle') || 'Add Quote'}
            </Text>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('quotes.modal.company') || 'Company ID'}
              </Text>
              <TextInput
                style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                placeholder="Company UUID"
                placeholderTextColor="#6b7280"
                value={form.company_id}
                onChangeText={(text) => setForm((f) => ({ ...f, company_id: text }))}
              />
              <Text style={[styles.modalHint, { color: colors.textMuted }]}>
                Enter company UUID. TODO: Add company picker
              </Text>
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('quotes.modal.opportunity') || 'Opportunity ID (optional)'}
              </Text>
              <TextInput
                style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                placeholder="Opportunity UUID (optional)"
                placeholderTextColor="#6b7280"
                value={form.opportunity_id}
                onChangeText={(text) => setForm((f) => ({ ...f, opportunity_id: text }))}
              />
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('quotes.modal.total') || 'Total Amount'}
              </Text>
              <TextInput
                style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                placeholder="24000"
                placeholderTextColor="#6b7280"
                value={form.total_amount}
                onChangeText={(text) => setForm((f) => ({ ...f, total_amount: text }))}
                keyboardType="numeric"
              />
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('quotes.modal.status') || 'Status'}
              </Text>
              <TextInput
                style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                placeholder="draft, sent, accepted"
                placeholderTextColor="#6b7280"
                value={form.status}
                onChangeText={(text) => setForm((f) => ({ ...f, status: text }))}
              />
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('quotes.modal.quoteDate') || 'Quote Date'}
              </Text>
              <TextInput
                style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#6b7280"
                value={form.quote_date}
                onChangeText={(text) => setForm((f) => ({ ...f, quote_date: text }))}
              />
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('quotes.modal.expiryDate') || 'Expiry Date'}
              </Text>
              <TextInput
                style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                placeholder="YYYY-MM-DD (optional)"
                placeholderTextColor="#6b7280"
                value={form.expiry_date}
                onChangeText={(text) => setForm((f) => ({ ...f, expiry_date: text }))}
              />
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('quotes.modal.currency') || 'Currency'}
              </Text>
              <TextInput
                style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                placeholder="USD"
                placeholderTextColor="#6b7280"
                value={form.currency}
                onChangeText={(text) => setForm((f) => ({ ...f, currency: text }))}
              />
            </View>

            <View style={styles.modalActions}>
              {editingId && (
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalButtonTertiary]}
                  onPress={() => {
                    setModalVisible(false);
                    openItemsModal(quotes.find(q => q.id === editingId)!);
                  }}
                >
                  <Text style={styles.modalButtonTertiaryText}>
                    {t('quotes.manageItems') || 'Manage Items'}
                  </Text>
                </TouchableOpacity>
              )}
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

      {/* Quote Items Modal */}
      <Modal
        transparent
        visible={itemsModalVisible}
        animationType="fade"
        onRequestClose={() => setItemsModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              styles.itemsModalCard,
              { backgroundColor: colors.surface, borderColor: colors.cardBorder },
            ]}
          >
            <View style={styles.itemsModalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                {t('quotes.itemsTitle') || 'Quote Items'}
              </Text>
              <TouchableOpacity onPress={() => setItemsModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.itemsList}>
              {loadingItems ? (
                <ActivityIndicator size="large" color={colors.primary} />
              ) : quoteItems.length === 0 ? (
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                  {t('quotes.noItems') || 'No items yet'}
                </Text>
              ) : (
                quoteItems.map((item) => (
                  <View
                    key={item.id}
                    style={[
                      styles.itemCard,
                      { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.itemName, { color: colors.textPrimary }]}>
                        {getProductName(item.product_id) ||
                          item.description ||
                          t('quotes.itemDescription') ||
                          'Item'}
                      </Text>
                      <Text style={[styles.itemMeta, { color: colors.textMuted }]}>
                        {(t('quotes.itemQuantity') || 'Quantity') +
                          `: ${item.quantity} × ${item.unit_price}`}{' '}
                        {item.discount_percent > 0 && `(-${item.discount_percent}%)`}
                      </Text>
                      <Text style={[styles.itemTotal, { color: colors.textPrimary }]}>
                        {(t('quotes.table.total') || 'Total') +
                          `: ${item.line_total.toFixed(2)}`}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => handleDeleteItem(item.id)}
                      style={styles.deleteItemButton}
                    >
                      <Ionicons name="trash-outline" size={18} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </ScrollView>

            <View style={styles.itemForm}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('quotes.addItem') || 'Add Item'}
              </Text>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('quotes.itemDescription') || 'Description'}
                </Text>
                <TextInput
                  style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                  placeholder={t('quotes.itemDescription') || 'Item description'}
                  placeholderTextColor="#6b7280"
                  value={itemForm.description}
                  onChangeText={(text) => setItemForm((f) => ({ ...f, description: text }))}
                />
              </View>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('quotes.itemQuantity') || 'Quantity'}
                </Text>
                <TextInput
                  style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                  placeholder="1"
                  placeholderTextColor="#6b7280"
                  value={itemForm.quantity}
                  onChangeText={(text) => setItemForm((f) => ({ ...f, quantity: text }))}
                  keyboardType="numeric"
                />
              </View>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('quotes.itemUnitPrice') || 'Unit Price'}
                </Text>
                <TextInput
                  style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                  placeholder="0.00"
                  placeholderTextColor="#6b7280"
                  value={itemForm.unit_price}
                  onChangeText={(text) => setItemForm((f) => ({ ...f, unit_price: text }))}
                  keyboardType="decimal-pad"
                />
              </View>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('quotes.itemDiscount') || 'Discount (%)'}
                </Text>
                <TextInput
                  style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                  placeholder="0"
                  placeholderTextColor="#6b7280"
                  value={itemForm.discount_percent}
                  onChangeText={(text) => setItemForm((f) => ({ ...f, discount_percent: text }))}
                  keyboardType="numeric"
                />
              </View>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonPrimary]}
                onPress={handleSaveItem}
              >
                <Text style={styles.modalButtonPrimaryText}>
                  {t('quotes.addItem') || 'Add Item'}
                </Text>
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
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  amountText: {
    fontSize: 14,
    fontWeight: '600',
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
  modalButtonTertiary: {
    backgroundColor: '#1f2937',
    borderWidth: 1,
    borderColor: '#374151',
  },
  modalButtonTertiaryText: {
    color: '#e5e7eb',
    fontSize: 13,
  },
  itemsModalCard: {
    width: 360,
    maxHeight: '90%',
  },
  itemsModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  itemsList: {
    maxHeight: 300,
    marginBottom: 16,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    justifyContent: 'space-between',
  },
  itemName: {
    fontSize: 14,
    fontWeight: '600',
  },
  itemMeta: {
    fontSize: 12,
    marginTop: 4,
  },
  itemTotal: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
  deleteItemButton: {
    padding: 4,
  },
  itemForm: {
    borderTopWidth: 1,
    borderTopColor: '#1f2937',
    paddingTop: 12,
  },
});

