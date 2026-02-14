import React, { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, ScrollView, Modal, TextInput, TouchableOpacity, Pressable, ActivityIndicator, Alert, RefreshControl, Platform, Animated } from 'react-native';
import * as Sharing from 'expo-sharing';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import DatePickerField from '../../components/DatePickerField';
import ScreenShell from '../../components/ScreenShell';
import FadeInUp from '../../components/FadeInUp';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../state/ThemeContext';

const ACCENT = {
  teal: '#14b8a6',
  tealLight: '#5eead4',
  tealDark: '#0d9488',
  amber: '#f59e0b',
  rose: '#f43f5e',
  violet: '#8b5cf6',
  emerald: '#10b981',
  sky: '#0ea5e9',
};

export type StatusConfig = { gradient: [string, string]; text: string; icon: string; label: string; glow: string };
const STATUS_CONFIG: Record<string, StatusConfig> = {
  approved: { gradient: ['#10b981', '#059669'], text: '#ffffff', icon: 'checkmark-circle', label: 'Approved', glow: 'rgba(16, 185, 129, 0.4)' },
  accepted: { gradient: ['#10b981', '#059669'], text: '#ffffff', icon: 'checkmark-circle', label: 'Approved', glow: 'rgba(16, 185, 129, 0.4)' },
  sent: { gradient: ['#0ea5e9', '#0284c7'], text: '#ffffff', icon: 'paper-plane', label: 'Sent', glow: 'rgba(14, 165, 233, 0.4)' },
  pending_approval: { gradient: ['#8b5cf6', '#7c3aed'], text: '#ffffff', icon: 'hourglass', label: 'Pending', glow: 'rgba(139, 92, 246, 0.4)' },
  proposal: { gradient: ['#8b5cf6', '#7c3aed'], text: '#ffffff', icon: 'hourglass', label: 'Pending', glow: 'rgba(139, 92, 246, 0.4)' },
  changes_requested: { gradient: ['#f59e0b', '#d97706'], text: '#ffffff', icon: 'alert-circle', label: 'Changes', glow: 'rgba(245, 158, 11, 0.4)' },
  rejected: { gradient: ['#f43f5e', '#e11d48'], text: '#ffffff', icon: 'close-circle', label: 'Rejected', glow: 'rgba(244, 63, 94, 0.4)' },
  won: { gradient: ['#10b981', '#059669'], text: '#ffffff', icon: 'trophy', label: 'Won', glow: 'rgba(16, 185, 129, 0.4)' },
  lost: { gradient: ['#f43f5e', '#e11d48'], text: '#ffffff', icon: 'close-circle', label: 'Lost', glow: 'rgba(244, 63, 94, 0.4)' },
  draft: { gradient: ['#64748b', '#475569'], text: '#ffffff', icon: 'document-text', label: 'Draft', glow: 'rgba(100, 116, 139, 0.3)' },
};
function getStatusConfig(status: string): StatusConfig {
  return STATUS_CONFIG[status] || STATUS_CONFIG.draft;
}

import { useAuth } from '../../hooks/useAuth';
import { Quote, QuoteItem, Company, Contact, Product, ProductCategory } from '../../types/database';
import { useConfirmDeleteWithUndo } from '../../hooks/useConfirmDeleteWithUndo';
import { buildQuotePdfHtml, generateQuotePdf } from '../../utils/quotePdf';
import { useDeleteConfirm } from '../../context/DeleteConfirmContext';
import { useToast } from '../../context/ToastContext';
import TableFilter, { TableFilterState } from '../../components/TableFilter';
import FilterModal from '../../components/FilterModal';
import { PickerModal, type PickerOption } from '../../components/PickerModal';
import { formatDateDisplay } from '../../utils/dateHelpers';
import { getErrorMessage } from '../../utils/api/errorHandling';
import { useResponsive } from '../../utils/responsive';
import { useCompaniesQuery } from '../../queries/companies/queries';
import { useProductsQuery, useProductCategoriesQuery } from '../../queries/products/queries';
import { useContactsQuery } from '../../queries/contacts/queries';
import { useQuotesQuery, useQuoteItemsQuery } from '../../queries/quotes/queries';
import { useCreateQuote, useUpdateQuote, useDeleteQuote } from '../../queries/quotes/mutations';
import { useCreateQuoteItem, useDeleteQuoteItem } from '../../queries/quotes/mutations';
import { styles } from './styles';

export default function QuotesScreen() {
  const [filters, setFilters] = useState<TableFilterState>({
    search: '',
    fromDate: '',
    toDate: '',
  });

  const {
    data: quotesData,
    isLoading: loading,
    isFetchingNextPage: loadingMore,
    hasNextPage: hasMore,
    fetchNextPage,
    refetch
  } = useQuotesQuery(filters);

  const quotes = quotesData?.pages.flatMap(page => page.data) ?? [];
  const totalCount = quotesData?.pages[0]?.count ?? null;

  const { data: companiesData } = useCompaniesQuery();
  const companies = companiesData?.pages.flatMap(page => page.data) ?? [];

  const { data: productsData } = useProductsQuery();
  const products = productsData?.pages.flatMap(page => page.data) ?? [];

  const { data: contactsData } = useContactsQuery();
  const contacts = contactsData?.pages.flatMap(page => page.data) ?? [];

  const { data: categoriesData = [] } = useProductCategoriesQuery();
  const categories = categoriesData || [];

  const { user, appUser } = useAuth();
  const { confirmDeleteWithUndo } = useConfirmDeleteWithUndo();
  const { showDeleteConfirm } = useDeleteConfirm();
  const { showError } = useToast();

  const createQuoteMutation = useCreateQuote();
  const updateQuoteMutation = useUpdateQuote();
  const deleteQuoteMutation = useDeleteQuote();

  const isCreating = createQuoteMutation.isPending;
  const isUpdating = updateQuoteMutation.isPending;
  const isDeleting = deleteQuoteMutation.isPending;

  const [modalVisible, setModalVisible] = useState(false);
  const [itemsModalVisible, setItemsModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [companyPickerVisible, setCompanyPickerVisible] = useState(false);
  const [contactPickerVisible, setContactPickerVisible] = useState(false);
  const [productPickerVisible, setProductPickerVisible] = useState(false);
  const [currencyPickerVisible, setCurrencyPickerVisible] = useState(false);
  const [statusPickerVisible, setStatusPickerVisible] = useState(false);

  const { data: quoteItems = [], isLoading: loadingItems } = useQuoteItemsQuery(editingId, !!editingId);

  const createQuoteItemMutation = useCreateQuoteItem();
  const deleteQuoteItemMutation = useDeleteQuoteItem();

  const isCreatingItem = createQuoteItemMutation.isPending;
  const isDeletingItem = deleteQuoteItemMutation.isPending;
  const [itemForm, setItemForm] = useState({
    product_id: '',
    description: '',
    quantity: '1',
    unit_price: '',
    discount_percent: '0',
  });
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [form, setForm] = useState({
    company_id: '',
    contact_id: '',
    total_amount: '',
    status: 'draft',
    quote_date: '',
    expiry_date: '',
    currency: 'SAR',
    lost_reason: '',
    note: '',
  });

  const { t } = useTranslation();
  const { colors } = useTheme();
  const { shouldUseMobileFilter, isSmallScreen } = useResponsive();

  const todayYmd = useMemo(() => new Date().toISOString().split('T')[0], []);

  const canApproveQuotes = useMemo(() => {
    if (!appUser) return false;
    return appUser.role === 'admin' || appUser.role === 'super-admin' || appUser.can_approve_quotes;
  }, [appUser]);

  const companyById = useMemo(() => new Map(companies.map((c: Company) => [c.id, c])), [companies]);
  const contactById = useMemo(() => new Map(contacts.map((c: Contact) => [c.id, c])), [contacts]);
  const productById = useMemo(() => new Map(products.map((p: Product) => [p.id, p])), [products]);

  const editingQuote = useMemo(
    () => (editingId ? quotes.find((q: Quote) => q.id === editingId) ?? null : null),
    [quotes, editingId]
  );

  const [currentQuote, setCurrentQuote] = useState<Quote | null>(null);
  const [approvalComment, setApprovalComment] = useState('');
  const [showApprovalModal, setShowApprovalModal] = useState<'approve' | 'reject' | 'request_changes' | null>(null);

  const isQuoteLocked =
    !canApproveQuotes && !!currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected');
  const isItemsLocked =
    !canApproveQuotes && !!editingQuote && (editingQuote.status === 'approved' || editingQuote.status === 'rejected');

  const formatQuoteAmount = useCallback((amount: number | string, currency?: string) => {
    const prefix =
      currency === 'SAR' || !currency
        ? 'SAR '
        : currency === 'USD'
          ? '$'
          : `${currency} `;
    return `${prefix}${Number(amount || 0).toLocaleString()}`;
  }, []);

  const getCompanyName = useCallback((companyId: string) => companyById.get(companyId)?.name ?? '', [companyById]);

  const getSelectedCompanyName = () => (form.company_id ? getCompanyName(form.company_id) : '');

  const handleSelectCompany = (companyId: string) => {
    setForm((f) => ({ ...f, company_id: companyId, contact_id: '' }));
    setCompanyPickerVisible(false);
  };

  const getContactName = useCallback(
    (contactId: string | null) => {
      if (!contactId) return t('common.none') || 'No contact';
      const contact = contactById.get(contactId);
      if (!contact) return t('common.none') || 'No contact';
      return `${contact.first_name} ${contact.last_name || ''}`.trim() || contact.email || t('common.none') || 'No contact';
    },
    [contactById, t]
  );

  const getFilteredContacts = () =>
    form.company_id ? contacts.filter((c: Contact) => c.company_id === form.company_id) : [];

  const getContact = useCallback((contactId: string | null) => (contactId ? contactById.get(contactId) ?? null : null), [contactById]);

  const getProductName = useCallback((productId: string | null) => (productId ? productById.get(productId)?.name ?? '' : ''), [productById]);

  const getSelectedProductName = () => (itemForm.product_id ? getProductName(itemForm.product_id) : '');

  const handleSelectProduct = (productId: string) => {
    const selected = productById.get(productId) ?? null;
    setItemForm((f) => ({
      ...f,
      product_id: productId,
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

  const recalculateQuoteTotal = async (quoteId: string) => {
    try {
      const { fetchQuoteItems } = await import('../../services/quotes');
      const items = await fetchQuoteItems(quoteId);
      const total = items.reduce((sum, item) => sum + item.line_total, 0);
      await updateQuoteMutation.mutateAsync({ id: quoteId, updates: { total_amount: total } });
    } catch (error) {
      console.error('Error recalculating quote total:', error);
    }
  };

  const openItemsModal = (quote: Quote) => {
    if (!canApproveQuotes && (quote.status === 'approved' || quote.status === 'rejected')) {
      Alert.alert(
        t('common.error') || 'Error',
        t('quotes.cannotEditApprovedOrRejected') || 'You cannot edit quotes that are approved or rejected'
      );
      return;
    }

    setEditingId(quote.id);
    setItemsModalVisible(true);
  };

  const handleSaveItem = async () => {
    if (!editingId) return;

    if (isItemsLocked) {
      Alert.alert(
        t('common.error') || 'Error',
        t('quotes.cannotEditApprovedOrRejected') || 'You cannot edit quotes that are approved or rejected'
      );
      return;
    }

    if (!itemForm.unit_price) {
      Alert.alert(
        t('common.error') || 'Error',
        t('quotes.itemUnitPrice') || 'Unit price is required'
      );
      return;
    }

    if (!itemForm.product_id && !itemForm.description?.trim()) {
      Alert.alert(
        t('common.error') || 'Error',
        t('quotes.itemDescriptionOrProductRequired') || 'Please select a product or enter a description for this item.'
      );
      return;
    }

    if (itemForm.product_id) {
      const existingItem = quoteItems.find((item: QuoteItem) => item.product_id === itemForm.product_id);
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
      await createQuoteItemMutation.mutateAsync(itemData);
      setItemForm({ product_id: '', description: '', quantity: '1', unit_price: '', discount_percent: '0' });
      await recalculateQuoteTotal(editingId);
    } catch (error: any) {
      const msg = getErrorMessage(error);
      const isRls = /row-level security|violates row-level security policy/i.test(msg);
      Alert.alert(
        t('common.error') || 'Error',
        isRls
          ? (t('quotes.itemPermissionError') || 'You don’t have permission to add or edit items on this quote. If this persists, ask an admin to check quote permissions.')
          : msg
      );
    }
  };

  const handleDeleteItem = (item: QuoteItem) => {
    if (!editingId) {
      Alert.alert(
        t('common.error') || 'Error',
        'Unable to delete item: No quote ID found'
      );
      return;
    }

    if (isItemsLocked) {
      Alert.alert(
        t('common.error') || 'Error',
        t('quotes.cannotEditApprovedOrRejected') || 'You cannot edit quotes that are approved or rejected'
      );
      return;
    }

    const quoteIdForCallbacks = editingId;

    confirmDeleteWithUndo({
      confirmTitle: t('common.delete') || 'Delete',
      confirmMessage:
        t('quotes.deleteItemConfirm') || 'Are you sure you want to delete this item?',
      cancelLabel: t('common.cancel') || 'Cancel',
      confirmLabel: t('common.delete') || 'Delete',
      successMessage: t('quotes.itemDeleted') || 'Item deleted',
      undoSuccessMessage: t('quotes.itemRestored') || 'Item restored',
      deleteAction: async () => {
        await deleteQuoteItemMutation.mutateAsync({ id: item.id, quoteId: quoteIdForCallbacks });
        return { error: null };
      },
      onAfterDelete: async () => {
        await recalculateQuoteTotal(quoteIdForCallbacks);
      },
      restoreAction: async () => {
        await createQuoteItemMutation.mutateAsync({
          quote_id: item.quote_id,
          product_id: item.product_id,
          description: item.description,
          quantity: item.quantity,
          unit_price: item.unit_price,
          discount_percent: item.discount_percent,
          line_total: item.line_total,
        });
        return { error: null };
      },
      onAfterRestore: async () => {
        await recalculateQuoteTotal(quoteIdForCallbacks);
      },
    });
  };

  const openAdd = () => {
    setEditingId(null);
    setForm({ company_id: '', contact_id: '', total_amount: '', status: 'draft', quote_date: todayYmd, expiry_date: '', currency: 'SAR', lost_reason: '', note: '' });
    setModalVisible(true);
  };

  const openEdit = useCallback(
    (quote: Quote) => {
      if (!canApproveQuotes && quote.status === 'rejected') {
        Alert.alert(
          t('common.error') || 'Error',
          t('quotes.cannotEditApprovedOrRejected') || 'You cannot edit quotes that are rejected'
        );
        return;
      }
      setEditingId(quote.id);
      setCurrentQuote(quote);
      setForm({
        company_id: quote.company_id || '',
        contact_id: quote.contact_id || '',
        total_amount: quote.total_amount?.toString() || '',
        status: quote.status || 'draft',
        quote_date: quote.quote_date || '',
        expiry_date: quote.expiry_date || '',
        currency: quote.currency || 'SAR',
        lost_reason: quote.lost_reason || '',
        note: quote.note || '',
      });
      setApprovalComment('');
      setShowApprovalModal(null);
      setModalVisible(true);
    },
    [canApproveQuotes, t]
  );

  const handleExportPdf = useCallback(
    async (quote: Quote) => {
      setExportingId(quote.id);
      try {
        const { fetchQuoteItems } = await import('../../services/quotes');
        const items = (await fetchQuoteItems(quote.id)).map((it) => ({
          ...it,
          description: getProductName(it.product_id) || it.description,
        }));

        let watermarkText: string | undefined;
        if (quote.status !== 'approved') {
          let creatorName = 'Unknown';
          if (quote.created_by) {
            try {
              const { supabase } = await import('../../utils/supabase');
              const { data: creator } = await supabase
                .from('app_user')
                .select('full_name')
                .eq('id', quote.created_by)
                .single();
              if (creator?.full_name) {
                creatorName = creator.full_name;
              }
            } catch (err) {
              console.warn('Failed to fetch creator name:', err);
            }
          }
          const exporterName = appUser?.full_name || user?.email || 'Unknown';
          watermarkText = `Created by: ${creatorName} — Exported by: ${exporterName}`;
        }

        const pdfParams = {
          quote,
          company: companies.find((c) => c.id === quote.company_id) || null,
          contact: getContact(quote.contact_id),
          items,
        };

        if (Platform.OS === 'web') {
          const { html } = buildQuotePdfHtml(pdfParams, {
            webPreview: true,
            watermarkText,
          });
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

        const { uri, fileName } = await generateQuotePdf(pdfParams, { watermarkText });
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
    },
    [companies, appUser, user, t, getProductName, getContact]
  );

  const handleDeleteQuote = useCallback(
    (quote: Quote) => {
      showDeleteConfirm({
        title: t('common.delete') || 'Delete Quote',
        message: t('quotes.deleteConfirm') || `Are you sure you want to delete this quote for ${getCompanyName(quote.company_id)}?`,
        confirmLabel: t('common.delete') || 'Delete',
        cancelLabel: t('common.cancel') || 'Cancel',
        onConfirm: async () => {
          try {
            await deleteQuoteMutation.mutateAsync(quote.id);
          } catch (error: any) {
            Alert.alert(
              t('common.error') || 'Error',
              error.message || t('quotes.deleteFailed') || 'Failed to delete quote'
            );
          }
        },
      });
    },
    [showDeleteConfirm, t, getCompanyName, deleteQuoteMutation]
  );

  const handleSave = async () => {
    if (!form.company_id) {
      Alert.alert(
        t('common.error') || 'Error',
        t('contacts.companyRequired') || 'Company is required'
      );
      return;
    }

    if (editingId && !canApproveQuotes && currentQuote && currentQuote.status === 'rejected') {
      Alert.alert(
        t('common.error') || 'Error',
        t('quotes.cannotEditApprovedOrRejected') || 'You cannot edit quotes that are rejected'
      );
      return;
    }

    const saving = isCreating || isUpdating;
    try {
      let finalStatus = form.status;
      const currentQuoteStatus = currentQuote?.status || 'draft';

      if (editingId && !canApproveQuotes && currentQuoteStatus === 'approved') {
        if (!['won', 'lost'].includes(finalStatus)) {
          Alert.alert(
            t('common.error') || 'Error',
            t('quotes.invalidStatusForApproved') || 'You can only set outcome to "Won" or "Lost"'
          );
          return;
        }
        await updateQuoteMutation.mutateAsync({
          id: editingId,
          updates: {
            status: finalStatus,
            ...(finalStatus === 'lost' && { lost_reason: form.lost_reason || null }),
          },
        });
        setModalVisible(false);
        setCurrentQuote(null);
        setEditingId(null);
        return;
      }

      if (!canApproveQuotes) {
        if (['rejected', 'won', 'lost'].includes(currentQuoteStatus)) {
          Alert.alert(t('common.error') || 'Error', t('quotes.cannotChangeStatus') || 'You cannot change this status');
          return;
        }
        if (!['draft', 'pending_approval'].includes(finalStatus)) {
          Alert.alert(
            t('common.error') || 'Error',
            t('quotes.invalidStatusForNew') || 'You can only set status to "draft" or "sent"'
          );
          return;
        }
      }

      const data = {
        company_id: form.company_id,
        contact_id: form.contact_id || null,
        total_amount: form.total_amount ? parseFloat(form.total_amount) : 0,
        status: finalStatus,
        quote_date: form.quote_date || new Date().toISOString().split('T')[0],
        expiry_date: form.expiry_date || null,
        currency: form.currency || 'SAR',
        lost_reason: form.lost_reason || null,
        note: form.note || null,
        created_by: user?.id || null,
        reviewed_by: currentQuote?.reviewed_by ?? null,
        reviewed_at: currentQuote?.reviewed_at ?? null,
        review_comment: currentQuote?.review_comment ?? null,
      };

      if (editingId) {
        await updateQuoteMutation.mutateAsync({ id: editingId, updates: data });
        setModalVisible(false);
      } else {
        await createQuoteMutation.mutateAsync(data);
        setModalVisible(false);
      }
    } catch (error: any) {
      Alert.alert(t('common.error') || 'Error', error.message || 'An error occurred');
    }
  };

  const handleApproveQuote = async (quoteId: string) => {
    try {
      await updateQuoteMutation.mutateAsync({
        id: quoteId,
        updates: {
          status: 'approved',
          reviewed_by: user?.id || null,
          reviewed_at: new Date().toISOString(),
          review_comment: null,
        }
      });
      setModalVisible(false);
    } catch (error: any) {
      Alert.alert(t('common.error') || 'Error', error.message || 'An error occurred');
    }
  };

  const handleRejectQuote = async (quoteId: string, comment: string) => {
    if (!comment.trim()) {
      Alert.alert(
        t('common.error') || 'Error',
        t('quotes.rejectCommentRequired') || 'Please provide a reason for rejection'
      );
      return;
    }
    try {
      await updateQuoteMutation.mutateAsync({
        id: quoteId,
        updates: {
          status: 'rejected',
          reviewed_by: user?.id || null,
          reviewed_at: new Date().toISOString(),
          review_comment: comment,
        }
      });
      setModalVisible(false);
    } catch (error: any) {
      Alert.alert(t('common.error') || 'Error', error.message || 'An error occurred');
    }
  };

  const handleRequestChanges = async (quoteId: string, comment: string) => {
    if (!comment.trim()) {
      Alert.alert(
        t('common.error') || 'Error',
        t('quotes.changesCommentRequired') || 'Please provide details about requested changes'
      );
      return;
    }
    try {
      await updateQuoteMutation.mutateAsync({
        id: quoteId,
        updates: {
          status: 'changes_requested',
          note: comment,
          reviewed_by: user?.id || null,
          reviewed_at: new Date().toISOString(),
          review_comment: comment,
        }
      });
      setModalVisible(false);
    } catch (error: any) {
      Alert.alert(t('common.error') || 'Error', error.message || 'An error occurred');
    }
  };

  const handleResubmitQuote = async (quoteId: string) => {
    try {
      await updateQuoteMutation.mutateAsync({
        id: quoteId,
        updates: {
          status: 'pending_approval',
          note: null,
          reviewed_by: null,
          reviewed_at: null,
          review_comment: null,
        }
      });
      setModalVisible(false);
    } catch (error: any) {
      Alert.alert(t('common.error') || 'Error', error.message || 'An error occurred');
    }
  };

  const [refreshing, setRefreshing] = useState(false);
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
    ({ item, index }: { item: Quote; index: number }) => (
      <QuoteRow
        item={item}
        index={index}
        onEdit={openEdit}
        onExport={handleExportPdf}
        onDelete={handleDeleteQuote}
        getCompanyName={getCompanyName}
        getContactName={getContactName}
        formatQuoteAmount={formatQuoteAmount}
        isSmallScreen={isSmallScreen}
        colors={colors}
        exportingId={exportingId}
      />
    ),
    [
      openEdit,
      handleExportPdf,
      handleDeleteQuote,
      getCompanyName,
      getContactName,
      formatQuoteAmount,
      isSmallScreen,
      colors,
      exportingId,
    ]
  );

  return (
    <ScreenShell>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerTitleRow}>
            <View style={styles.headerIconWrapper}>
              <LinearGradient
                colors={[ACCENT.teal, ACCENT.tealDark]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.headerIconGradient}
              >
                <Ionicons name="layers" size={22} color="#ffffff" />
              </LinearGradient>
              <View style={[styles.headerIconGlow, { backgroundColor: ACCENT.teal }]} />
            </View>
            <View style={styles.headerTitleContainer}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>
                {t('quotes.title')}
              </Text>
              <View style={styles.headerSubtitle}>
                <View style={[styles.onlineDot, { backgroundColor: ACCENT.emerald }]} />
                <Text style={[styles.count, { color: colors.textMuted }]}>
                  {totalCount ?? quotes.length} {(totalCount ?? quotes.length) === 1 ? 'quote' : 'quotes'}
                </Text>
              </View>
            </View>
          </View>
          <View style={styles.headerActions}>
            {shouldUseMobileFilter && (
              <TouchableOpacity
                style={[styles.filterButton, { backgroundColor: `${colors.textPrimary}08`, borderColor: `${colors.textPrimary}15` }]}
                onPress={() => setFilterModalVisible(true)}
                activeOpacity={0.7}
              >
                <Ionicons name="funnel-outline" size={18} color={colors.textPrimary} />
                {(filters.search.trim() !== '' || filters.fromDate !== '' || filters.toDate !== '') && (
                  <View style={[styles.filterBadge, { backgroundColor: ACCENT.rose }]}>
                    <Text style={styles.filterBadgeText}>
                      {[filters.search.trim() !== '', filters.fromDate !== '', filters.toDate !== ''].filter(Boolean).length}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.addButton}
              onPress={openAdd}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={[ACCENT.teal, ACCENT.tealDark]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.addButtonGradient}
              >
                <View style={styles.addButtonIcon}>
                  <Ionicons name="add" size={20} color="#ffffff" />
                </View>
                <Text style={styles.addButtonText}>New Quote</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <QuoteStats quotes={quotes} formatQuoteAmount={formatQuoteAmount} />

      {shouldUseMobileFilter ? (
        <FilterModal
          visible={filterModalVisible}
          onClose={() => setFilterModalVisible(false)}
          onApply={handleApplyFilter}
          onReset={handleClearFilter}
          initialFilters={filters}
        />
      ) : (
        <TableFilter
          onApply={handleApplyFilter}
          onClear={handleClearFilter}
          initialFilters={filters}
        />
      )}

      {!isSmallScreen && (
        <View style={[styles.tableHeader, { backgroundColor: `${colors.textPrimary}05`, borderColor: `${colors.textPrimary}10` }]}>
          <Text style={[styles.colHeader, { flex: 1.8, color: colors.textMuted }]}>
            {t('quotes.table.company')}
          </Text>
          <Text style={[styles.colHeader, { flex: 1.2, color: colors.textMuted }]}>
            {t('quotes.table.status')}
          </Text>
          <Text style={[styles.colHeader, { flex: 1, color: colors.textMuted }]}>
            {t('quotes.table.createdAt') || 'Created'}
          </Text>
          <Text style={[styles.colHeader, { flex: 1, color: colors.textMuted }]}>
            {t('quotes.table.updatedAt') || 'Updated'}
          </Text>
          <Text style={[styles.colHeader, { flex: 1, textAlign: 'right', color: colors.textMuted }]}>
            {t('quotes.table.total')}
          </Text>
          <View style={{ width: 100 }} />
        </View>
      )}

      <FlatList
        data={quotes}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          quotes.length === 0 && !loading && styles.emptyScrollContent,
        ]}
        style={{ flex: 1 }}
        alwaysBounceVertical
        overScrollMode="always"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        onEndReached={() => {
          if (hasMore && !loadingMore && !loading) {
            fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          loading ? (
            <View style={styles.skeletonContainer}>
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <View style={[styles.emptyStateCard, { backgroundColor: colors.cardBg, borderColor: `${ACCENT.teal}20` }]}>
                <View style={styles.emptyDecoration}>
                  <View style={[styles.emptyDecoCircle1, { backgroundColor: `${ACCENT.teal}08` }]} />
                  <View style={[styles.emptyDecoCircle2, { backgroundColor: `${ACCENT.violet}06` }]} />
                </View>

                <View style={styles.emptyIconWrapper}>
                  <LinearGradient
                    colors={[`${ACCENT.teal}20`, `${ACCENT.violet}15`]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.emptyIconGradient}
                  >
                    <Ionicons name="document-text-outline" size={40} color={ACCENT.teal} />
                  </LinearGradient>
                  <View style={[styles.emptyIconRing, { borderColor: `${ACCENT.teal}30` }]} />
                </View>

                <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                  No quotes yet
                </Text>
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                  Start creating professional quotes{'\n'}for your clients today
                </Text>

                <TouchableOpacity
                  style={styles.emptyStateButton}
                  onPress={openAdd}
                  activeOpacity={0.9}
                >
                  <LinearGradient
                    colors={[ACCENT.teal, ACCENT.tealDark]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.emptyStateButtonGradient}
                  >
                    <Ionicons name="add-circle" size={20} color="#ffffff" />
                    <Text style={styles.emptyStateButtonText}>
                      Create Your First Quote
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>

                <View style={styles.emptyHints}>
                  <View style={styles.emptyHintItem}>
                    <Ionicons name="flash" size={14} color={ACCENT.amber} />
                    <Text style={[styles.emptyHintText, { color: colors.textMuted }]}>Quick PDF export</Text>
                  </View>
                  <View style={styles.emptyHintItem}>
                    <Ionicons name="shield-checkmark" size={14} color={ACCENT.emerald} />
                    <Text style={[styles.emptyHintText, { color: colors.textMuted }]}>Approval workflow</Text>
                  </View>
                </View>
              </View>
            </View>
          )
        }
        ListFooterComponent={
          loadingMore ? (
            <View style={styles.footerLoader}>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : null
        }
        renderItem={renderItem}
      />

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
                  isQuoteLocked && { opacity: 0.5 },
                ]}
                onPress={() => {
                  if (isQuoteLocked) {
                    return;
                  }
                  setCompanyPickerVisible(true);
                }}
                disabled={isQuoteLocked}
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
                {t('quotes.modal.contact') || 'Contact (optional)'}
              </Text>
              <TouchableOpacity
                style={[
                  styles.modalInput,
                  styles.dropdownButton,
                  { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                  isQuoteLocked && { opacity: 0.5 },
                ]}
                onPress={() => {
                  if (isQuoteLocked) {
                    return;
                  }
                  if (!form.company_id) {
                    Alert.alert(
                      t('common.error') || 'Error',
                      t('quotes.modal.selectCompanyFirst') || 'Please select a company first'
                    );
                    return;
                  }
                  setContactPickerVisible(true);
                }}
                disabled={isQuoteLocked}
              >
                <Text
                  style={[
                    styles.dropdownText,
                    { color: form.contact_id ? colors.textPrimary : '#6b7280' },
                  ]}
                >
                  {!form.company_id
                    ? (t('quotes.modal.selectCompanyFirst') || 'Select company first')
                    : form.contact_id
                      ? getContactName(form.contact_id)
                      : (t('quotes.modal.contactPlaceholder') || 'Select Contact (Optional)')}
                </Text>
                <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            {editingId && (currentQuote?.note ?? currentQuote?.review_comment) && form.status !== 'changes_requested' && (
              <View style={[styles.modalField, { backgroundColor: colors.cardBg, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.cardBorder }]}>
                <Text style={[styles.modalLabel, { color: colors.textMuted, marginBottom: 8 }]}>
                  {currentQuote?.status === 'rejected'
                    ? (t('quotes.rejectionReason') || 'Rejection Reason')
                    : (t('quotes.requestedChanges') || 'Requested Changes')}
                </Text>
                <Text style={[styles.dropdownText, { color: colors.textPrimary }]}>
                  {currentQuote?.status === 'changes_requested' && currentQuote?.note
                    ? currentQuote.note
                    : currentQuote?.review_comment}
                </Text>
              </View>
            )}

            {(form.status === 'changes_requested' || currentQuote?.status === 'changes_requested') && (
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('quotes.requestedChanges') || 'Requested Changes'} / {t('quotes.modal.note') || 'Note'}
                </Text>
                <TextInput
                  style={[
                    styles.modalInput,
                    { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                  ]}
                  placeholder={t('quotes.modal.notePlaceholder') || 'Instructions or note (e.g. what to update)'}
                  placeholderTextColor="#6b7280"
                  value={form.note}
                  onChangeText={(text) => setForm((f) => ({ ...f, note: text }))}
                  multiline
                  numberOfLines={3}
                />
              </View>
            )}

            {(form.status === 'rejected' || form.status === 'lost') && (
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('quotes.modal.lostReason') || 'Lost Reason'}
                </Text>
                <TextInput
                  style={[
                    styles.modalInput,
                    { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                    isQuoteLocked && { opacity: 0.5 },
                  ]}
                  placeholder={t('quotes.modal.lostReasonPlaceholder') || 'Enter reason for losing this quote'}
                  placeholderTextColor="#6b7280"
                  value={form.lost_reason}
                  onChangeText={(text) => {
                    if (isQuoteLocked) {
                      return;
                    }
                    setForm((f) => ({ ...f, lost_reason: text }));
                  }}
                  multiline
                  numberOfLines={3}
                  editable={canApproveQuotes || !editingId || !currentQuote || (currentQuote.status !== 'approved' && currentQuote.status !== 'rejected')}
                />
              </View>
            )}

            {editingId && (
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('quotes.modal.total') || 'Total Amount'}
                </Text>
                <TextInput
                  style={[
                    styles.modalInput,
                    { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                    isQuoteLocked && { opacity: 0.5 },
                  ]}
                  placeholder="24000"
                  placeholderTextColor="#6b7280"
                  value={form.total_amount}
                  onChangeText={(text) => {
                    if (isQuoteLocked) {
                      return;
                    }
                    setForm((f) => ({ ...f, total_amount: text }));
                  }}
                  keyboardType="numeric"
                  editable={canApproveQuotes || !editingId || !currentQuote || (currentQuote.status !== 'approved' && currentQuote.status !== 'rejected')}
                />
              </View>
            )}

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {!canApproveQuotes && currentQuote?.status === 'approved'
                  ? (t('quotes.modal.outcome') || 'Outcome (customer accepted/rejected)')
                  : (t('quotes.modal.status') || 'Status')}
              </Text>
              <TouchableOpacity
                style={[
                  styles.modalInput,
                  styles.dropdownButton,
                  { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                  !canApproveQuotes && editingId && currentQuote && currentQuote.status === 'rejected' && { opacity: 0.5 },
                ]}
                onPress={() => {
                  if (!canApproveQuotes && editingId && currentQuote && currentQuote.status === 'rejected') {
                    return;
                  }
                  setStatusPickerVisible(true);
                }}
                disabled={isQuoteLocked}
              >
                <Text
                  style={[
                    styles.dropdownText,
                    { color: form.status ? colors.textPrimary : '#6b7280' },
                  ]}
                >
                  {!canApproveQuotes && currentQuote?.status === 'approved' && form.status === 'approved'
                    ? (t('quotes.modal.chooseOutcome') || 'Choose outcome (Won / Lost)')
                    : (form.status || 'draft')}
                </Text>
                <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
              </TouchableOpacity>
              {!canApproveQuotes && !editingId && (
                <Text style={[styles.modalHint, { color: colors.textMuted }]}>
                  {t('quotes.userStatusHintNew') || 'You can set status to "draft" or "sent" (submit for approval)'}
                </Text>
              )}
              {!canApproveQuotes && editingId && currentQuote?.status !== 'approved' && (
                <Text style={[styles.modalHint, { color: colors.textMuted }]}>
                  {t('quotes.userStatusHint') || 'You can set status to "draft" or "sent"'}
                </Text>
              )}
              {!canApproveQuotes && editingId && currentQuote?.status === 'approved' && (
                <Text style={[styles.modalHint, { color: colors.textMuted }]}>
                  {t('quotes.userStatusHintOutcome') || 'Set outcome: "Won" (customer accepted) or "Lost" (customer rejected)'}
                </Text>
              )}
            </View>

            {editingId && canApproveQuotes && currentQuote && currentQuote.status === 'pending_approval' && (
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted, marginBottom: 8 }]}>
                  {t('quotes.approvalActions') || 'Approval Actions'}
                </Text>
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  <TouchableOpacity
                    style={[styles.modalButton, { backgroundColor: '#10b981', flex: 1, minWidth: 100 }]}
                    onPress={() => handleApproveQuote(currentQuote.id)}
                    disabled={isUpdating}
                  >
                    <Text style={[styles.modalButtonPrimaryText, { fontSize: 12 }]}>
                      {t('quotes.approve') || 'Approve'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalButton, { backgroundColor: '#f59e0b', flex: 1, minWidth: 100 }]}
                    onPress={() => setShowApprovalModal('request_changes')}
                    disabled={isUpdating}
                  >
                    <Text style={[styles.modalButtonPrimaryText, { fontSize: 12 }]}>
                      {t('quotes.requestChanges') || 'Request Changes'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalButton, { backgroundColor: '#ef4444', flex: 1, minWidth: 100 }]}
                    onPress={() => setShowApprovalModal('reject')}
                    disabled={isUpdating}
                  >
                    <Text style={[styles.modalButtonPrimaryText, { fontSize: 12 }]}>
                      {t('quotes.reject') || 'Reject'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {editingId && !canApproveQuotes && currentQuote && currentQuote.status === 'changes_requested' && currentQuote.created_by === user?.id && (
              <View style={styles.modalField}>
                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: colors.primary }]}
                  onPress={() => handleResubmitQuote(currentQuote.id)}
                  disabled={isCreating || isUpdating}
                >
                  <Text style={styles.modalButtonPrimaryText}>
                    {t('quotes.resubmit') || 'Resubmit for Approval'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            <DatePickerField
              label={t('quotes.modal.quoteDate') || 'Quote Date'}
              value={form.quote_date || todayYmd}
              onChange={(date) => {
                if (isQuoteLocked) {
                  return;
                }
                setForm((f) => ({ ...f, quote_date: date }));
              }}
              placeholder="YYYY-MM-DD"
              colors={colors}
              containerStyle={styles.modalField}
              labelStyle={{ ...styles.modalLabel, color: colors.textMuted }}
              inputStyle={[
                styles.modalInput,
                isQuoteLocked && { opacity: 0.5 },
              ]}
              textStyle={{ color: colors.textPrimary }}
              placeholderColor="#6b7280"
              editable={canApproveQuotes || !editingId || !currentQuote || (currentQuote.status !== 'approved' && currentQuote.status !== 'rejected')}
            />

            <DatePickerField
              label={t('quotes.modal.expiryDate') || 'Expiry Date'}
              value={form.expiry_date || ''}
              onChange={(date) => {
                if (isQuoteLocked) {
                  return;
                }
                setForm((f) => ({ ...f, expiry_date: date }));
              }}
              placeholder="YYYY-MM-DD (optional)"
              colors={colors}
              containerStyle={styles.modalField}
              labelStyle={{ ...styles.modalLabel, color: colors.textMuted }}
              inputStyle={[
                styles.modalInput,
                isQuoteLocked && { opacity: 0.5 },
              ]}
              textStyle={{ color: colors.textPrimary }}
              placeholderColor="#6b7280"
              editable={canApproveQuotes || !editingId || !currentQuote || (currentQuote.status !== 'approved' && currentQuote.status !== 'rejected')}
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
                  isQuoteLocked && { opacity: 0.5 },
                ]}
                onPress={() => {
                  if (isQuoteLocked) {
                    return;
                  }
                  setCurrencyPickerVisible(true);
                }}
                disabled={isQuoteLocked}
              >
                <Text
                  style={[
                    styles.dropdownText,
                    { color: form.currency ? colors.textPrimary : '#6b7280' },
                  ]}
                >
                  {form.currency || 'SAR'}
                </Text>
                <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalActions}>
              {editingId && (
                <TouchableOpacity
                  style={[
                    styles.modalButton,
                    styles.modalButtonTertiary,
                    {
                      borderColor: colors.cardBorder,
                      backgroundColor: colors.cardBg,
                    },
                    isQuoteLocked && { opacity: 0.5 },
                  ]}
                  onPress={() => {
                    if (isQuoteLocked) {
                      return;
                    }
                    setModalVisible(false);
                    editingQuote && openItemsModal(editingQuote);
                  }}
                  disabled={isQuoteLocked}
                >
                  <Text style={[styles.modalButtonTertiaryText, { color: colors.textPrimary }]}>
                    {t('quotes.manageItems') || 'Manage Items'}
                  </Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  styles.modalButtonSecondary,
                  { borderColor: colors.cardBorder, backgroundColor: colors.cardBg },
                ]}
                onPress={() => {
                  setModalVisible(false);
                }}
              >
                <Text style={[styles.modalButtonSecondaryText, { color: colors.textPrimary }]}>
                  {t('common.cancel')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  styles.modalButtonPrimary,
                  ((isCreating || isUpdating) || isQuoteLocked) && { opacity: 0.6 },
                ]}
                onPress={handleSave}
                disabled={(isCreating || isUpdating) || isQuoteLocked}
              >
                {(isCreating || isUpdating) ? (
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
                quoteItems.map((item: QuoteItem) => (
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
                          `: ${item.quantity} × ${item.unit_price}`}{' '}
                        {item.discount_percent > 0 && `(-${item.discount_percent}%)`}
                      </Text>
                      <Text style={[styles.itemTotal, { color: colors.textPrimary }]}>
                        {(t('quotes.table.total') || 'Total') +
                          `: ${item.line_total.toFixed(2)}`}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => handleDeleteItem(item)}
                      style={({ pressed }) => [
                        styles.deleteItemButton,
                        {
                          backgroundColor: pressed ? 'rgba(239, 68, 68, 0.1)' : 'transparent',
                          opacity: pressed ? 0.7 : isItemsLocked ? 0.5 : 1,
                        },
                      ]}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      disabled={isItemsLocked}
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
                      : (t('quotes.itemProductOrCustom') || 'Select Product or add one-time item below')}
                  </Text>
                  <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
                </TouchableOpacity>
                {!itemForm.product_id && (
                  <Text style={[styles.modalHint, { color: colors.textMuted, marginTop: 4 }]}>
                    {t('quotes.itemCustomHint') || 'Leave as "Custom" and fill description + price for a one-time item (not saved to products).'}
                  </Text>
                )}
              </View>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('quotes.itemDescription') || 'Description'}
                  {!itemForm.product_id && (
                    <Text style={{ color: colors.textMuted, fontWeight: '400', fontSize: 12 }}> {t('quotes.requiredForCustom') || '(required for one-time items)'}</Text>
                  )}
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
                style={[styles.modalButton, styles.modalButtonPrimary, isItemsLocked && { opacity: 0.6 }]}
                onPress={handleSaveItem}
                disabled={isItemsLocked}
              >
                <Text style={styles.modalButtonPrimaryText}>
                  {t('quotes.addItem') || 'Add Item'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <PickerModal
        visible={companyPickerVisible}
        onClose={() => setCompanyPickerVisible(false)}
        title={t('quotes.modal.company') || 'Select Company'}
        options={companies.map((c: Company) => ({ value: c.id, label: c.name }))}
        selectedValue={form.company_id || null}
        onSelect={(id) => handleSelectCompany(id)}
        emptyMessage={t('companies.noCompanies') || 'No companies available'}
        colors={colors}
      />

      <PickerModal
        visible={contactPickerVisible}
        onClose={() => setContactPickerVisible(false)}
        title={t('quotes.modal.contact') || 'Select Contact'}
        firstOption={{ value: '', label: t('common.none') || 'None (Optional)' }}
        options={getFilteredContacts().map((c: Contact) => ({
          value: c.id,
          label: `${c.first_name} ${c.last_name || ''}`.trim() || c.email || c.phone || 'Contact',
        }))}
        selectedValue={form.contact_id}
        onSelect={(id) => setForm((f) => ({ ...f, contact_id: id }))}
        emptyMessage={t('contacts.noContacts') || 'No contacts available'}
        colors={colors}
      />

      <PickerModal
        visible={productPickerVisible}
        onClose={() => setProductPickerVisible(false)}
        title={t('quotes.itemProduct') || 'Select Product'}
        firstOption={{
          value: '',
          label: t('quotes.itemCustomOption') || 'Custom / one-time item (no product)',
        }}
        options={products.map((p: Product) => ({
          value: p.id,
          label: p.base_price != null ? `${p.name} — ${p.base_price}` : p.name,
        }))}
        selectedValue={itemForm.product_id || null}
        onSelect={(id) => handleSelectProduct(id)}
        emptyMessage={t('products.noProducts') || 'No products available'}
        colors={colors}
      />

      <PickerModal
        visible={currencyPickerVisible}
        onClose={() => setCurrencyPickerVisible(false)}
        title={t('quotes.modal.currency') || 'Select Currency'}
        options={['SAR', 'USD'].map((c) => ({ value: c, label: c }))}
        selectedValue={form.currency}
        onSelect={(currency) => setForm((f) => ({ ...f, currency }))}
        colors={colors}
      />

      {(() => {
        const currentQuoteStatus = currentQuote?.status || 'draft';
        const statusLabels: Record<string, string> = {
          draft: 'Draft',
          sent: 'Sent',
          pending_approval: 'Sent',
          changes_requested: 'Changes requested',
          approved: 'Approved',
          rejected: 'Rejected',
          won: 'Won',
          lost: 'Lost',
        };
        let availableStatuses: string[];
        if (!canApproveQuotes) {
          if (currentQuoteStatus === 'approved') {
            availableStatuses = ['won', 'lost'];
          } else if (['rejected', 'won', 'lost'].includes(currentQuoteStatus)) {
            availableStatuses = [currentQuoteStatus];
          } else {
            availableStatuses = ['draft', 'pending_approval'];
          }
        } else {
          availableStatuses = ['draft', 'sent', 'changes_requested', 'approved', 'rejected'];
        }
        const statusOptions: PickerOption<string>[] = availableStatuses.map((status) => ({
          value: status,
          label: statusLabels[status] ?? status.replace('_', ' '),
          disabled:
            !canApproveQuotes &&
            !!editingId &&
            ['rejected', 'won', 'lost'].includes(currentQuoteStatus) &&
            status !== currentQuoteStatus,
        }));
        return (
          <PickerModal
            visible={statusPickerVisible}
            onClose={() => setStatusPickerVisible(false)}
            title={
              !canApproveQuotes && currentQuote?.status === 'approved'
                ? (t('quotes.modal.selectOutcome') || 'Select Outcome')
                : (t('quotes.modal.status') || 'Select Status')
            }
            options={statusOptions}
            selectedValue={form.status}
            onSelect={(status) => setForm((f) => ({ ...f, status }))}
            colors={colors}
          />
        );
      })()}

      <Modal
        transparent
        visible={showApprovalModal !== null}
        animationType="fade"
        onRequestClose={() => {
          setShowApprovalModal(null);
          setApprovalComment('');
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
              {showApprovalModal === 'reject'
                ? (t('quotes.rejectQuote') || 'Reject Quote')
                : (t('quotes.requestChanges') || 'Request Changes')}
            </Text>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {showApprovalModal === 'reject'
                  ? (t('quotes.rejectionReason') || 'Rejection Reason')
                  : (t('quotes.changesDetails') || 'Details of Requested Changes')}
              </Text>
              <TextInput
                style={[
                  styles.modalInput,
                  {
                    color: colors.textPrimary,
                    backgroundColor: colors.cardBg,
                    borderColor: colors.cardBorder,
                    minHeight: 100,
                    textAlignVertical: 'top',
                  },
                ]}
                placeholder={
                  showApprovalModal === 'reject'
                    ? (t('quotes.rejectionReasonPlaceholder') || 'Please provide a reason for rejection...')
                    : (t('quotes.changesDetailsPlaceholder') || 'Please describe what changes are needed...')
                }
                placeholderTextColor="#6b7280"
                value={approvalComment}
                onChangeText={setApprovalComment}
                multiline
                numberOfLines={4}
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  styles.modalButtonSecondary,
                  { borderColor: colors.cardBorder, backgroundColor: colors.cardBg },
                ]}
                onPress={() => {
                  setShowApprovalModal(null);
                  setApprovalComment('');
                }}
              >
                <Text style={[styles.modalButtonSecondaryText, { color: colors.textPrimary }]}>
                  {t('common.cancel')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  styles.modalButtonPrimary,
                  { backgroundColor: showApprovalModal === 'reject' ? '#ef4444' : '#f59e0b' },
                  (isUpdating || isCreating) && { opacity: 0.6 },
                ]}
                onPress={() => {
                  if (!currentQuote) return;
                  if (showApprovalModal === 'reject') {
                    handleRejectQuote(currentQuote.id, approvalComment);
                  } else if (showApprovalModal === 'request_changes') {
                    handleRequestChanges(currentQuote.id, approvalComment);
                  }
                }}
                disabled={(isCreating || isUpdating) || !approvalComment.trim()}
              >
                {(isCreating || isUpdating) ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.modalButtonPrimaryText}>
                    {showApprovalModal === 'reject'
                      ? (t('quotes.reject') || 'Reject')
                      : (t('quotes.requestChanges') || 'Request Changes')}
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

function StatusBadge({ status, size = 'normal' }: { status: string; size?: 'small' | 'normal' }) {
  const config = getStatusConfig(status);
  const isSmall = size === 'small';
  return (
    <View style={[styles.statusBadgeWrapper, isSmall && styles.statusBadgeSmall]}>
      <LinearGradient
        colors={config.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.statusBadgeGradient, isSmall && styles.statusBadgeGradientSmall]}
      >
        <Ionicons name={config.icon as any} size={isSmall ? 10 : 12} color={config.text} />
        <Text style={[styles.statusBadgeText, isSmall && styles.statusBadgeTextSmall, { color: config.text }]}>
          {config.label}
        </Text>
      </LinearGradient>
    </View>
  );
}

function QuoteStats({
  quotes,
  formatQuoteAmount,
}: {
  quotes: Quote[];
  formatQuoteAmount: (amount: number | string, currency?: string) => string;
}) {
  const { colors } = useTheme();
  const stats = useMemo(() => {
    const approved = quotes.filter((q: Quote) => q.status === 'approved' || q.status === 'accepted' || q.status === 'won').length;
    const pending = quotes.filter((q: Quote) => q.status === 'pending_approval' || q.status === 'proposal' || q.status === 'sent').length;
    const total = quotes.reduce((sum: number, q: Quote) => sum + (q.total_amount || 0), 0);
    return { approved, pending, total };
  }, [quotes]);
  if (quotes.length === 0) return null;
  return (
    <View style={styles.statsContainer}>
      <LinearGradient
        colors={[`${ACCENT.teal}15`, `${ACCENT.violet}10`]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.statsGradient, { borderColor: `${ACCENT.teal}30` }]}
      >
        <View style={styles.statItem}>
          <View style={[styles.statIconBg, { backgroundColor: `${ACCENT.emerald}20` }]}>
            <Ionicons name="checkmark-done" size={16} color={ACCENT.emerald} />
          </View>
          <View>
            <Text style={[styles.statValue, { color: colors.textPrimary }]}>{stats.approved}</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Approved</Text>
          </View>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <View style={[styles.statIconBg, { backgroundColor: `${ACCENT.violet}20` }]}>
            <Ionicons name="hourglass-outline" size={16} color={ACCENT.violet} />
          </View>
          <View>
            <Text style={[styles.statValue, { color: colors.textPrimary }]}>{stats.pending}</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Pending</Text>
          </View>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <View style={[styles.statIconBg, { backgroundColor: `${ACCENT.teal}20` }]}>
            <Ionicons name="wallet-outline" size={16} color={ACCENT.teal} />
          </View>
          <View>
            <Text style={[styles.statValue, { color: colors.textPrimary }]}>{formatQuoteAmount(stats.total, 'SAR')}</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Total Value</Text>
          </View>
        </View>
      </LinearGradient>
    </View>
  );
}

function SkeletonCard() {
  const { colors } = useTheme();
  const pulseAnim = useRef(new Animated.Value(0.3)).current;
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [pulseAnim]);
  return (
    <View style={[styles.skeletonCard, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
      <View style={styles.skeletonHeader}>
        <Animated.View style={[styles.skeletonAvatar, { opacity: pulseAnim, backgroundColor: colors.cardBorder }]} />
        <View style={styles.skeletonTextContainer}>
          <Animated.View style={[styles.skeletonTextLong, { opacity: pulseAnim, backgroundColor: colors.cardBorder }]} />
          <Animated.View style={[styles.skeletonTextShort, { opacity: pulseAnim, backgroundColor: colors.cardBorder }]} />
        </View>
      </View>
      <View style={styles.skeletonFooter}>
        <Animated.View style={[styles.skeletonBadge, { opacity: pulseAnim, backgroundColor: colors.cardBorder }]} />
        <Animated.View style={[styles.skeletonAmount, { opacity: pulseAnim, backgroundColor: colors.cardBorder }]} />
      </View>
    </View>
  );
}

type QuoteRowColors = Pick<
  ReturnType<typeof useTheme>['colors'],
  'textPrimary' | 'textMuted' | 'cardBg' | 'textSecondary' | 'cardBorder' | 'primary'
>;

type QuoteRowProps = {
  item: Quote;
  index: number;
  onEdit: (quote: Quote) => void;
  onExport: (quote: Quote) => void;
  onDelete: (quote: Quote) => void;
  getCompanyName: (id: string) => string;
  getContactName: (id: string | null) => string;
  formatQuoteAmount: (amount: number | string, currency?: string) => string;
  isSmallScreen: boolean;
  colors: QuoteRowColors;
  exportingId: string | null;
};

const QuoteRow = React.memo(function QuoteRow({
  item: q,
  index,
  onEdit,
  onExport,
  onDelete,
  getCompanyName,
  getContactName,
  formatQuoteAmount,
  isSmallScreen,
  colors,
  exportingId,
}: QuoteRowProps) {
  const statusConfig = getStatusConfig(q.status);
  return (
    <FadeInUp key={q.id} delay={30 * Math.min(index, 8)}>
      <Pressable
        style={({ pressed }) => [
          styles.card,
          isSmallScreen && styles.mobileCard,
          {
            backgroundColor: colors.cardBg,
            borderColor: `${colors.textPrimary}08`,
            transform: [{ scale: pressed ? 0.985 : 1 }],
          },
        ]}
        onPress={() => onEdit(q)}
      >
        {isSmallScreen ? (
          <>
            <View style={[styles.mobileCardAccent, { backgroundColor: statusConfig.gradient[0] }]} />
            <View style={styles.mobileCardContent}>
              <View style={styles.mobileCardRow}>
                <LinearGradient
                  colors={[`${statusConfig.gradient[0]}30`, `${statusConfig.gradient[1]}20`]}
                  style={styles.mobileAvatar}
                >
                  <Text style={[styles.mobileAvatarText, { color: statusConfig.gradient[0] }]}>
                    {getCompanyName(q.company_id).charAt(0).toUpperCase() || '?'}
                  </Text>
                </LinearGradient>
                <View style={styles.mobileInfo}>
                  <Text style={[styles.mobileCompanyName, { color: colors.textPrimary }]} numberOfLines={1}>
                    {getCompanyName(q.company_id) || 'Unknown Company'}
                  </Text>
                  <View style={styles.mobileContactRow}>
                    <Ionicons name="person" size={10} color={colors.textMuted} />
                    <Text style={[styles.mobileContactName, { color: colors.textMuted }]} numberOfLines={1}>
                      {getContactName(q.contact_id)}
                    </Text>
                  </View>
                </View>
                <View style={styles.mobileAmountCol}>
                  <Text style={[styles.mobileAmount, { color: colors.textPrimary }]}>
                    {formatQuoteAmount(q.total_amount, q.currency)}
                  </Text>
                  <StatusBadge status={q.status} size="small" />
                </View>
              </View>
              <View style={[styles.mobileMeta, { borderTopColor: `${colors.textPrimary}08` }]}>
                <View style={styles.mobileMetaGroup}>
                  <Ionicons name="calendar-outline" size={12} color={ACCENT.teal} />
                  <Text style={[styles.mobileMetaText, { color: colors.textMuted }]}>
                    {formatDateDisplay(q.created_at)}
                  </Text>
                </View>
                <View style={[styles.mobileMetaDot, { backgroundColor: colors.textMuted }]} />
                <View style={styles.mobileMetaGroup}>
                  <Ionicons name="sync-outline" size={12} color={ACCENT.violet} />
                  <Text style={[styles.mobileMetaText, { color: colors.textMuted }]}>
                    {formatDateDisplay(q.updated_at)}
                  </Text>
                </View>
              </View>
              <View style={styles.mobileActions}>
                <TouchableOpacity
                  style={[styles.mobileBtn, { backgroundColor: `${ACCENT.teal}15` }]}
                  onPress={(e) => {
                    e.stopPropagation?.();
                    onExport(q);
                  }}
                  disabled={exportingId === q.id}
                  activeOpacity={0.7}
                >
                  {exportingId === q.id ? (
                    <ActivityIndicator size="small" color={ACCENT.teal} />
                  ) : (
                    <>
                      <Ionicons name="download-outline" size={16} color={ACCENT.teal} />
                      <Text style={[styles.mobileBtnText, { color: ACCENT.teal }]}>Export</Text>
                    </>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.mobileBtn, { backgroundColor: `${ACCENT.rose}12` }]}
                  onPress={(e) => {
                    e.stopPropagation?.();
                    onDelete(q);
                  }}
                  activeOpacity={0.7}
                >
                  <Ionicons name="trash-outline" size={16} color={ACCENT.rose} />
                  <Text style={[styles.mobileBtnText, { color: ACCENT.rose }]}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          </>
        ) : (
          <>
            <View style={[styles.cardAccent, { backgroundColor: statusConfig.gradient[0] }]} />
            <View style={styles.desktopCompanyCell}>
              <LinearGradient
                colors={[`${ACCENT.teal}20`, `${ACCENT.violet}12`]}
                style={styles.desktopCompanyInitial}
              >
                <Text style={[styles.desktopCompanyInitialText, { color: ACCENT.teal }]}>
                  {getCompanyName(q.company_id).charAt(0).toUpperCase()}
                </Text>
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
                  {getCompanyName(q.company_id)}
                </Text>
                <View style={styles.contactRow}>
                  <Ionicons name="person-outline" size={11} color={colors.textMuted} />
                  <Text style={[styles.contactText, { color: colors.textMuted }]} numberOfLines={1}>
                    {getContactName(q.contact_id)}
                  </Text>
                </View>
              </View>
            </View>
            <View style={{ flex: 1.2 }}>
              <StatusBadge status={q.status} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.dateText, { color: colors.textSecondary }]}>
                {formatDateDisplay(q.created_at)}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.dateText, { color: colors.textSecondary }]}>
                {formatDateDisplay(q.updated_at)}
              </Text>
            </View>
            <View style={{ flex: 1, alignItems: 'flex-end' }}>
              <Text style={[styles.amountText, { color: colors.textPrimary }]}>
                {formatQuoteAmount(q.total_amount, q.currency)}
              </Text>
            </View>
            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: `${ACCENT.teal}12` }]}
                onPress={(e) => {
                  e.stopPropagation?.();
                  onExport(q);
                }}
                disabled={exportingId === q.id}
                activeOpacity={0.8}
              >
                {exportingId === q.id ? (
                  <ActivityIndicator size="small" color={ACCENT.teal} />
                ) : (
                  <Ionicons name="cloud-download-outline" size={18} color={ACCENT.teal} />
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: `${ACCENT.rose}10` }]}
                onPress={(e) => {
                  e.stopPropagation?.();
                  onDelete(q);
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="trash-outline" size={18} color={ACCENT.rose} />
              </TouchableOpacity>
            </View>
          </>
        )}
      </Pressable>
    </FadeInUp>
  );
});
