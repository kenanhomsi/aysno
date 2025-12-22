import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Modal, TextInput, TouchableOpacity, Pressable, ActivityIndicator, Alert, RefreshControl, Platform } from 'react-native';
import * as Sharing from 'expo-sharing';
import { Ionicons } from '@expo/vector-icons';
import DatePickerField from '../../components/DatePickerField';
import ScreenShell from '../../components/ScreenShell';
import FadeInUp from '../../components/FadeInUp';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../state/ThemeContext';
import { useQuotes } from '../../hooks/useQuotes';
import { useCompanies } from '../../hooks/useCompanies';
import { useOpportunities } from '../../hooks/useOpportunities';
import { useContacts } from '../../hooks/useContacts';
import { useProducts } from '../../hooks/useProducts';
import { useAuth } from '../../hooks/useAuth';
import { Quote, QuoteItem } from '../../types/database';
import { useConfirmDeleteWithUndo } from '../../hooks/useConfirmDeleteWithUndo';
import { buildQuotePdfHtml, generateQuotePdf } from '../../utils/quotePdf';
import { useDeleteConfirm } from '../../context/DeleteConfirmContext';
import { useToast } from '../../context/ToastContext';

export default function QuotesScreen() {
  const { quotes, loading, refetch, createQuote, updateQuote, deleteQuote, fetchQuoteItems, createQuoteItem, deleteQuoteItem } = useQuotes();
  const { companies, refetch: refetchCompanies } = useCompanies();
  const { opportunities, refetch: refetchOpportunities } = useOpportunities();
  const { products, refetch: refetchProducts } = useProducts();
  const { contacts } = useContacts();
  const { user } = useAuth();
  const { confirmDeleteWithUndo } = useConfirmDeleteWithUndo();
  const { showDeleteConfirm } = useDeleteConfirm();
  const { showError } = useToast();
  const [modalVisible, setModalVisible] = useState(false);
  const [itemsModalVisible, setItemsModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [companyPickerVisible, setCompanyPickerVisible] = useState(false);
  const [opportunityPickerVisible, setOpportunityPickerVisible] = useState(false);
  const [productPickerVisible, setProductPickerVisible] = useState(false);
  const [currencyPickerVisible, setCurrencyPickerVisible] = useState(false);
  const [statusPickerVisible, setStatusPickerVisible] = useState(false);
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
    currency: 'SAR',
  });

  const { t } = useTranslation();
  const { colors } = useTheme();

  const todayYmd = useMemo(() => new Date().toISOString().split('T')[0], []);
  const formatQuoteAmount = (amount: number | string, currency?: string) => {
    const prefix =
      currency === 'SAR'
        ? 'SAR '
        : currency === 'USD' || !currency
          ? '$'
          : `${currency} `;

    return `${prefix}${Number(amount || 0).toLocaleString()}`;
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
    // Reset opportunity when company changes
    setForm((f) => ({ ...f, company_id: companyId, opportunity_id: '' }));
    setCompanyPickerVisible(false);
  };

  const getOpportunityName = (opportunityId: string | null) => {
    if (!opportunityId) return t('common.none') || 'No opportunity';
    const opp = opportunities.find((o) => o.id === opportunityId);
    return opp?.name || t('common.none') || 'No opportunity';
  };

  const getFilteredOpportunities = () => {
    if (!form.company_id) return [];
    return opportunities.filter((o) => o.company_id === form.company_id);
  };

  const getOpportunity = (opportunityId: string | null) => {
    if (!opportunityId) return null;
    return opportunities.find((o) => o.id === opportunityId) || null;
  };

  const getPrimaryContactForOpportunity = (opportunityId: string | null) => {
    const opp = getOpportunity(opportunityId);
    if (!opp || !opp.primary_contact_id) return null;
    return contacts.find((c) => c.id === opp.primary_contact_id) || null;
  };

  const getProductName = (productId: string | null) => {
    if (!productId) return '';
    const product = products.find((p) => p.id === productId);
    return product?.name || '';
  };

  const getSelectedProductName = () => {
    if (!itemForm.product_id) return '';
    return getProductName(itemForm.product_id);
  };

  const handleSelectProduct = (productId: string) => {
    const selected = products.find((p) => p.id === productId) || null;
    setItemForm((f) => ({
      ...f,
      product_id: productId,
      // Only auto-fill if user hasn't entered values yet
      description: f.description?.trim() ? f.description : (selected?.name || ''),
      unit_price:
        f.unit_price?.toString().trim()
          ? f.unit_price
          : selected?.base_price != null
            ? selected.base_price.toString()
            : f.unit_price,
    }));
    setProductPickerVisible(false);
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

  const recalculateQuoteTotal = async (quoteId: string) => {
    try {
      const items = await fetchQuoteItems(quoteId);
      const total = items.reduce((sum, item) => sum + item.line_total, 0);
      await updateQuote(quoteId, { total_amount: total });
      // Refresh quotes to update the UI
      await refetch();
    } catch (error) {
      console.error('Error recalculating quote total:', error);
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

    // Check for duplicate product if a product is selected
    if (itemForm.product_id) {
      const existingItem = quoteItems.find(item => item.product_id === itemForm.product_id);
      if (existingItem) {
        showError(
          t('quotes.duplicateProduct') || 'This product has already been added to the quote. Please select a different product or update the existing item.'
        );
        return;
      }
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
        await loadQuoteItems(editingId);
        await recalculateQuoteTotal(editingId);
      }
    } catch (error: any) {
      Alert.alert(t('common.error') || 'Error', error.message || 'An error occurred');
    }
  };

  const handleDeleteItem = (item: QuoteItem) => {
    console.log('handleDeleteItem called', { itemId: item.id, editingId });

    if (!editingId) {
      console.log('editingId is missing, showing alert');
      Alert.alert(
        t('common.error') || 'Error',
        'Unable to delete item: No quote ID found'
      );
      return;
    }

    const quoteIdForCallbacks = editingId; // Capture the current editingId
    console.log('Calling confirmDeleteWithUndo');

    confirmDeleteWithUndo({
      confirmTitle: t('common.delete') || 'Delete',
      confirmMessage:
        t('quotes.deleteItemConfirm') || 'Are you sure you want to delete this item?',
      cancelLabel: t('common.cancel') || 'Cancel',
      confirmLabel: t('common.delete') || 'Delete',
      successMessage: t('quotes.itemDeleted') || 'Item deleted',
      undoSuccessMessage: t('quotes.itemRestored') || 'Item restored',
      deleteAction: async () => {
        console.log('Executing deleteAction for item:', item.id);
        const result = await deleteQuoteItem(item.id);
        console.log('Delete result:', result);
        return result;
      },
      onAfterDelete: async () => {
        console.log('onAfterDelete: Reloading items for quote:', quoteIdForCallbacks);
        await loadQuoteItems(quoteIdForCallbacks);
        await recalculateQuoteTotal(quoteIdForCallbacks);
      },
      restoreAction: () =>
        createQuoteItem({
          quote_id: item.quote_id,
          product_id: item.product_id,
          description: item.description,
          quantity: item.quantity,
          unit_price: item.unit_price,
          discount_percent: item.discount_percent,
          line_total: item.line_total,
        }),
      onAfterRestore: async () => {
        await loadQuoteItems(quoteIdForCallbacks);
        await recalculateQuoteTotal(quoteIdForCallbacks);
      },
    });
  };

  const openAdd = () => {
    setEditingId(null);
    setForm({ company_id: '', opportunity_id: '', total_amount: '', status: 'draft', quote_date: todayYmd, expiry_date: '', currency: 'SAR' });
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

  const handleExportPdf = async (quote: Quote) => {
    setExportingId(quote.id);
    try {
      const items = (await fetchQuoteItems(quote.id)).map((it) => ({
        ...it,
        description: getProductName(it.product_id) || it.description,
      }));
      const pdfParams = {
        quote,
        company: companies.find((c) => c.id === quote.company_id) || null,
        contact: getPrimaryContactForOpportunity(quote.opportunity_id),
        opportunityName: getOpportunityName(quote.opportunity_id),
        items,
      };

      // Web: open a dedicated preview tab (so it's not the app UI), then user can Print/Save as PDF
      if (Platform.OS === 'web') {
        const { html, fileName } = buildQuotePdfHtml(pdfParams, { webPreview: true });
        const w = typeof window !== 'undefined' ? window.open('', '_blank') : null;
        if (!w) {
          Alert.alert(
            t('common.error') || 'Error',
            t('quotes.popupBlocked') || 'Popup blocked. Please allow popups and try again.'
          );
          return;
        }
        w.document.open();
        w.document.write(html);
        w.document.close();
        w.focus();
        return;
      }

      // Native: generate file and share/save
      const { uri, fileName } = await generateQuotePdf(pdfParams);

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          UTI: 'com.adobe.pdf',
          dialogTitle: fileName,
        });
      } else {
        Alert.alert(
          t('common.success') || 'Success',
          `${t('quotes.pdfReady') || 'PDF created'}: ${uri}`
        );
      }
    } catch (error: any) {
      Alert.alert(
        t('common.error') || 'Error',
        error.message || t('quotes.pdfExportFailed') || 'Failed to export quote PDF'
      );
    } finally {
      setExportingId(null);
    }
  };

  const handleDeleteQuote = (quote: Quote) => {
    showDeleteConfirm({
      title: t('common.delete') || 'Delete Quote',
      message: t('quotes.deleteConfirm') || `Are you sure you want to delete this quote for ${getCompanyName(quote.company_id)}?`,
      confirmLabel: t('common.delete') || 'Delete',
      cancelLabel: t('common.cancel') || 'Cancel',
      onConfirm: async () => {
        const { error } = await deleteQuote(quote.id);
        if (error) {
          Alert.alert(
            t('common.error') || 'Error',
            error.message || t('quotes.deleteFailed') || 'Failed to delete quote'
          );
        }
      },
    });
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

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        refetch(),
        refetchCompanies(),
        refetchOpportunities(),
        refetchProducts(),
      ]);
    } finally {
      setRefreshing(false);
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

      <ScrollView
        contentContainerStyle={[
          styles.listContent,
          (loading || quotes.length === 0) && styles.emptyScrollContent,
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
        ) : quotes.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              {t('quotes.noQuotes') || 'No quotes yet'}
            </Text>
          </View>
        ) : (
          quotes.map((q, index) => (
            <FadeInUp key={q.id} delay={60 * index}>
              <Pressable
                style={[
                  styles.card,
                  { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                ]}
                onPress={() => openEdit(q)}
              >
                <View style={{ flex: 1.8 }}>
                  <Text style={[styles.name, { color: colors.textPrimary, textAlign: 'left' }]}>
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
                    {formatQuoteAmount(q.total_amount, q.currency)}
                  </Text>
                </View>
                <View style={styles.actionButtons}>
                  <TouchableOpacity
                    style={[styles.exportButton, { borderColor: colors.cardBorder }]}
                    onPress={(e) => {
                      e.stopPropagation?.();
                      handleExportPdf(q);
                    }}
                    disabled={exportingId === q.id}
                  >
                    {exportingId === q.id ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <Ionicons name="download-outline" size={18} color={colors.textPrimary} />
                    )}
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.deleteButton, { borderColor: colors.cardBorder }]}
                    onPress={(e) => {
                      e.stopPropagation?.();
                      handleDeleteQuote(q);
                    }}
                  >
                    <Ionicons name="trash-outline" size={18} color="#ef4444" />
                  </TouchableOpacity>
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
        onRequestClose={() => {
          setModalVisible(false);
        }}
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
              <TouchableOpacity
                style={[
                  styles.modalInput,
                  styles.dropdownButton,
                  { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                ]}
                onPress={() => setCompanyPickerVisible(true)}
              >
                <Text
                  style={[
                    styles.dropdownText,
                    { color: form.company_id ? colors.textPrimary : '#6b7280' },
                  ]}
                >
                  {form.company_id
                    ? getSelectedCompanyName()
                    : (t('quotes.modal.companyPlaceholder') || 'Select Company')}
                </Text>
                <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('quotes.modal.opportunity') || 'Opportunity ID (optional)'}
              </Text>
              <TouchableOpacity
                style={[
                  styles.modalInput,
                  styles.dropdownButton,
                  { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                ]}
                onPress={() => {
                  if (!form.company_id) {
                    Alert.alert(
                      t('common.error') || 'Error',
                      t('quotes.modal.selectCompanyFirst') || 'Please select a company first'
                    );
                    return;
                  }
                  setOpportunityPickerVisible(true);
                }}
              >
                <Text
                  style={[
                    styles.dropdownText,
                    { color: form.opportunity_id ? colors.textPrimary : '#6b7280' },
                  ]}
                >
                  {!form.company_id
                    ? (t('quotes.modal.selectCompanyFirst') || 'Select company first')
                    : form.opportunity_id
                      ? getOpportunityName(form.opportunity_id)
                      : (t('quotes.modal.opportunityPlaceholder') || 'Select Opportunity (Optional)')}
                </Text>
                <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            {/* Hide Total Amount on Add; show on Edit/View */}
            {editingId && (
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
            )}

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('quotes.modal.status') || 'Status'}
              </Text>
              <TouchableOpacity
                style={[
                  styles.modalInput,
                  styles.dropdownButton,
                  { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                ]}
                onPress={() => setStatusPickerVisible(true)}
              >
                <Text
                  style={[
                    styles.dropdownText,
                    { color: form.status ? colors.textPrimary : '#6b7280' },
                  ]}
                >
                  {form.status || 'draft'}
                </Text>
                <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <DatePickerField
              label={t('quotes.modal.quoteDate') || 'Quote Date'}
              value={form.quote_date || todayYmd}
              onChange={(date) => setForm((f) => ({ ...f, quote_date: date }))}
              placeholder="YYYY-MM-DD"
              colors={colors}
              containerStyle={styles.modalField}
              labelStyle={{ ...styles.modalLabel, color: colors.textMuted }}
              inputStyle={styles.modalInput}
              textStyle={{ color: colors.textPrimary }}
              placeholderColor="#6b7280"
            />

            <DatePickerField
              label={t('quotes.modal.expiryDate') || 'Expiry Date'}
              value={form.expiry_date || ''}
              onChange={(date) => setForm((f) => ({ ...f, expiry_date: date }))}
              placeholder="YYYY-MM-DD (optional)"
              colors={colors}
              containerStyle={styles.modalField}
              labelStyle={{ ...styles.modalLabel, color: colors.textMuted }}
              inputStyle={styles.modalInput}
              textStyle={{ color: colors.textPrimary }}
              placeholderColor="#6b7280"
            />

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('quotes.modal.currency') || 'Currency'}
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
                onPress={() => {
                  setModalVisible(false);
                }}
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
        statusBarTranslucent
        presentationStyle="overFullScreen"
        onRequestClose={() => setItemsModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFillObject}
            onPress={() => setItemsModalVisible(false)}
          />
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

            <ScrollView
              style={styles.itemsList}
              nestedScrollEnabled={true}
              scrollEnabled={true}
              keyboardShouldPersistTaps="handled"
            >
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
                    <View style={styles.itemCardContent}>
                      <Text style={[styles.itemName, { color: colors.textPrimary }]}>
                        {getProductName(item.product_id) ||
                          item.description ||
                          t('quotes.itemDescription') ||
                          'Item'}
                      </Text>
                      <Text style={[styles.itemMeta, { color: colors.textMuted }]}>
                        {(t('quotes.itemQuantity') || 'Quantity') +
                          `: ${item.quantity} ├ù ${item.unit_price}`}{' '}
                        {item.discount_percent > 0 && `(-${item.discount_percent}%)`}
                      </Text>
                      <Text style={[styles.itemTotal, { color: colors.textPrimary }]}>
                        {(t('quotes.table.total') || 'Total') +
                          `: ${item.line_total.toFixed(2)}`}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        console.log('Delete button pressed for item:', item.id);
                        handleDeleteItem(item);
                      }}
                      style={({ pressed }) => [
                        styles.deleteItemButton,
                        {
                          backgroundColor: pressed ? 'rgba(239, 68, 68, 0.1)' : 'transparent',
                          opacity: pressed ? 0.7 : 1,
                        },
                      ]}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Ionicons name="trash-outline" size={20} color="#ef4444" />
                    </Pressable>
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
                  {t('quotes.itemProduct') || 'Product'}
                </Text>
                <TouchableOpacity
                  style={[
                    styles.modalInput,
                    styles.dropdownButton,
                    { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                  ]}
                  onPress={() => setProductPickerVisible(true)}
                >
                  <Text
                    style={[
                      styles.dropdownText,
                      { color: itemForm.product_id ? colors.textPrimary : '#6b7280' },
                    ]}
                  >
                    {itemForm.product_id
                      ? getSelectedProductName()
                      : (t('quotes.itemProductPlaceholder') || 'Select Product (Optional)')}
                  </Text>
                  <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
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

      {/* Company Picker Modal */}
      <Modal
        transparent
        visible={companyPickerVisible}
        animationType="slide"
        onRequestClose={() => setCompanyPickerVisible(false)}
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
                {t('quotes.modal.company') || 'Select Company'}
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
                      { borderBottomColor: colors.cardBorder },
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

      {/* Opportunity Picker Modal */}
      <Modal
        transparent
        visible={opportunityPickerVisible}
        animationType="slide"
        onRequestClose={() => setOpportunityPickerVisible(false)}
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
                {t('quotes.modal.opportunity') || 'Select Opportunity'}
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
                  { borderBottomColor: colors.cardBorder },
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

              {getFilteredOpportunities().length === 0 ? (
                <View style={styles.pickerEmpty}>
                  <Text style={[styles.pickerEmptyText, { color: colors.textMuted }]}>
                    {t('opportunities.noOpportunities') || 'No opportunities available'}
                  </Text>
                </View>
              ) : (
                getFilteredOpportunities().map((opp) => (
                  <TouchableOpacity
                    key={opp.id}
                    style={[
                      styles.pickerItem,
                      form.opportunity_id === opp.id && styles.pickerItemSelected,
                      { borderBottomColor: colors.cardBorder },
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
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Product Picker Modal (for Quote Items) */}
      <Modal
        transparent
        visible={productPickerVisible}
        animationType="slide"
        onRequestClose={() => setProductPickerVisible(false)}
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
                {t('quotes.itemProduct') || 'Select Product'}
              </Text>
              <TouchableOpacity onPress={() => setProductPickerVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.pickerList}>
              <TouchableOpacity
                style={[
                  styles.pickerItem,
                  !itemForm.product_id && styles.pickerItemSelected,
                  { borderBottomColor: colors.cardBorder },
                ]}
                onPress={() => {
                  setItemForm((f) => ({ ...f, product_id: '' }));
                  setProductPickerVisible(false);
                }}
              >
                <Text style={[styles.pickerItemText, { color: colors.textPrimary }]}>
                  {t('common.none') || 'None (Optional)'}
                </Text>
                {!itemForm.product_id && (
                  <Ionicons name="checkmark" size={20} color={colors.primary} />
                )}
              </TouchableOpacity>

              {products.length === 0 ? (
                <View style={styles.pickerEmpty}>
                  <Text style={[styles.pickerEmptyText, { color: colors.textMuted }]}>
                    {t('products.noProducts') || 'No products available'}
                  </Text>
                </View>
              ) : (
                products.map((p) => (
                  <TouchableOpacity
                    key={p.id}
                    style={[
                      styles.pickerItem,
                      itemForm.product_id === p.id && styles.pickerItemSelected,
                      { borderBottomColor: colors.cardBorder },
                    ]}
                    onPress={() => handleSelectProduct(p.id)}
                  >
                    <Text style={[styles.pickerItemText, { color: colors.textPrimary }]}>
                      {p.name}
                      {p.base_price != null ? ` — ${p.base_price}` : ''}
                    </Text>
                    {itemForm.product_id === p.id && (
                      <Ionicons name="checkmark" size={20} color={colors.primary} />
                    )}
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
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
                {t('quotes.modal.currency') || 'Select Currency'}
              </Text>
              <TouchableOpacity onPress={() => setCurrencyPickerVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.pickerList}>
              {['SAR', 'USD'].map((currency) => (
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

      {/* Status Picker Modal */}
      <Modal
        transparent
        visible={statusPickerVisible}
        animationType="slide"
        onRequestClose={() => setStatusPickerVisible(false)}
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
                {t('quotes.modal.status') || 'Select Status'}
              </Text>
              <TouchableOpacity onPress={() => setStatusPickerVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.pickerList}>
              {['draft', 'sent', 'proposal', 'rejected'].map((status) => (
                <TouchableOpacity
                  key={status}
                  style={[
                    styles.pickerItem,
                    form.status === status && styles.pickerItemSelected,
                    { borderBottomColor: colors.cardBorder },
                  ]}
                  onPress={() => {
                    setForm((f) => ({ ...f, status }));
                    setStatusPickerVisible(false);
                  }}
                >
                  <Text style={[styles.pickerItemText, { color: colors.textPrimary, textTransform: 'capitalize' }]}>
                    {status}
                  </Text>
                  {form.status === status && (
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
  statusBadge: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  amountText: {
    fontSize: 14,
    fontWeight: '600',
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 10,
  },
  exportButton: {
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButton: {
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  itemCardContent: {
    flex: 1,
    marginRight: 8,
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
    padding: 8,
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  itemForm: {
    borderTopWidth: 1,
    borderTopColor: '#1f2937',
    paddingTop: 12,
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


