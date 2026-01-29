import React, { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, ScrollView, Modal, TextInput, TouchableOpacity, Pressable, ActivityIndicator, Alert, RefreshControl, Platform, Animated, Dimensions } from 'react-native';
import * as Sharing from 'expo-sharing';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import DatePickerField from '../../components/DatePickerField';
import ScreenShell from '../../components/ScreenShell';
import FadeInUp from '../../components/FadeInUp';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../state/ThemeContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Accent colors for a unique look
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

import { useAuth } from '../../hooks/useAuth';
import { Quote, QuoteItem, Company, Contact, Product, ProductCategory } from '../../types/database';
import { useConfirmDeleteWithUndo } from '../../hooks/useConfirmDeleteWithUndo';
import { buildQuotePdfHtml, generateQuotePdf } from '../../utils/quotePdf';
import { useDeleteConfirm } from '../../context/DeleteConfirmContext';
import { useToast } from '../../context/ToastContext';
import TableFilter, { TableFilterState } from '../../components/TableFilter';
import FilterModal from '../../components/FilterModal';
import { formatDateDisplay } from '../../utils/dateHelpers';
import { useResponsive } from '../../utils/responsive';
import { changeLanguage } from 'i18next';
import { useCompaniesQuery } from '../../queries/companies/queries';
import { useProductsQuery, useProductCategoriesQuery } from '../../queries/products/queries';
import { useContactsQuery } from '../../queries/contacts/queries';
import { useQuotesQuery, useQuoteItemsQuery } from '../../queries/quotes/queries';
import { useCreateQuote, useUpdateQuote, useDeleteQuote } from '../../queries/quotes/mutations';
import { useCreateQuoteItem, useDeleteQuoteItem } from '../../queries/quotes/mutations';

export default function QuotesScreen() {
  const [filters, setFilters] = useState<TableFilterState>({
    search: '',
    fromDate: '',
    toDate: '',
  });

  // Use v2 hooks
  const {
    data: quotesData,
    isLoading: loading,
    isFetchingNextPage: loadingMore,
    hasNextPage: hasMore,
    fetchNextPage,
    refetch
  } = useQuotesQuery(filters);

  // Flatten pages from infinite query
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

  // Use v2 mutation hooks
  const createQuoteMutation = useCreateQuote();
  const updateQuoteMutation = useUpdateQuote();
  const deleteQuoteMutation = useDeleteQuote();

  const isCreating = createQuoteMutation.isPending;
  const isUpdating = updateQuoteMutation.isPending;
  const isDeleting = deleteQuoteMutation.isPending;

  // React Query handles refetching automatically, no need for useFocusEffect

  const [modalVisible, setModalVisible] = useState(false);
  const [itemsModalVisible, setItemsModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [companyPickerVisible, setCompanyPickerVisible] = useState(false);
  const [contactPickerVisible, setContactPickerVisible] = useState(false);
  const [productPickerVisible, setProductPickerVisible] = useState(false);
  const [currencyPickerVisible, setCurrencyPickerVisible] = useState(false);
  const [statusPickerVisible, setStatusPickerVisible] = useState(false);

  // Use v2 hook for quote items
  const { data: quoteItems = [], isLoading: loadingItems } = useQuoteItemsQuery(editingId, !!editingId);

  // Use v2 quote item mutations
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
  });

  const { t } = useTranslation();
  const { colors } = useTheme();
  const { shouldUseMobileFilter, isSmallScreen } = useResponsive();

  const todayYmd = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Check if current user can approve quotes
  const canApproveQuotes = useMemo(() => {
    if (!appUser) return false;
    return appUser.role === 'admin' || appUser.role === 'super-admin' || appUser.can_approve_quotes;
  }, [appUser]);

  const formatQuoteAmount = (amount: number | string, currency?: string) => {
    const prefix =
      currency === 'SAR' || !currency
        ? 'SAR '
        : currency === 'USD'
          ? '$'
          : `${currency} `;

    return `${prefix}${Number(amount || 0).toLocaleString()}`;
  };

  // Status configuration with unique gradient colors
  const getStatusConfig = (status: string) => {
    const configs: Record<string, { gradient: [string, string]; text: string; icon: string; label: string; glow: string }> = {
      approved: { gradient: ['#10b981', '#059669'], text: '#ffffff', icon: 'checkmark-circle', label: 'Approved', glow: 'rgba(16, 185, 129, 0.4)' },
      accepted: { gradient: ['#10b981', '#059669'], text: '#ffffff', icon: 'checkmark-circle', label: 'Approved', glow: 'rgba(16, 185, 129, 0.4)' },
      sent: { gradient: ['#0ea5e9', '#0284c7'], text: '#ffffff', icon: 'paper-plane', label: 'Sent', glow: 'rgba(14, 165, 233, 0.4)' },
      pending_approval: { gradient: ['#8b5cf6', '#7c3aed'], text: '#ffffff', icon: 'hourglass', label: 'Pending', glow: 'rgba(139, 92, 246, 0.4)' },
      proposal: { gradient: ['#8b5cf6', '#7c3aed'], text: '#ffffff', icon: 'hourglass', label: 'Pending', glow: 'rgba(139, 92, 246, 0.4)' },
      changes_requested: { gradient: ['#f59e0b', '#d97706'], text: '#ffffff', icon: 'alert-circle', label: 'Changes', glow: 'rgba(245, 158, 11, 0.4)' },
      rejected: { gradient: ['#f43f5e', '#e11d48'], text: '#ffffff', icon: 'close-circle', label: 'Rejected', glow: 'rgba(244, 63, 94, 0.4)' },
      lost: { gradient: ['#f43f5e', '#e11d48'], text: '#ffffff', icon: 'close-circle', label: 'Rejected', glow: 'rgba(244, 63, 94, 0.4)' },
      draft: { gradient: ['#64748b', '#475569'], text: '#ffffff', icon: 'document-text', label: 'Draft', glow: 'rgba(100, 116, 139, 0.3)' },
    };
    return configs[status] || configs.draft;
  };

  // Animated status badge with gradient
  const StatusBadge = ({ status, size = 'normal' }: { status: string; size?: 'small' | 'normal' }) => {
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
  };

  // Stats summary component
  const QuoteStats = () => {
    const stats = useMemo(() => {
      const approved = quotes.filter((q: Quote) => q.status === 'approved' || q.status === 'accepted').length;
      const pending = quotes.filter((q: Quote) => q.status === 'pending_approval' || q.status === 'proposal').length;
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
  };

  // Skeleton loader for cards
  const SkeletonCard = () => {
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
    }, []);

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
  };

  const getCompanyName = (companyId: string) => {
    const company = companies.find((c: Company) => c.id === companyId);
    return company?.name || '';
  };

  const getSelectedCompanyName = () => {
    if (!form.company_id) return '';
    return getCompanyName(form.company_id);
  };

  const handleSelectCompany = (companyId: string) => {
    // Reset contact when company changes
    setForm((f) => ({ ...f, company_id: companyId, contact_id: '' }));
    setCompanyPickerVisible(false);
  };

  const getContactName = (contactId: string | null) => {
    if (!contactId) return t('common.none') || 'No contact';
    const contact = contacts.find((c: Contact) => c.id === contactId);
    if (!contact) return t('common.none') || 'No contact';
    return `${contact.first_name} ${contact.last_name || ''}`.trim() || contact.email || t('common.none') || 'No contact';
  };

  const getFilteredContacts = () => {
    if (!form.company_id) return [];
    return contacts.filter((c: Contact) => c.company_id === form.company_id);
  };

  const getContact = (contactId: string | null) => {
    if (!contactId) return null;
    return contacts.find((c: Contact) => c.id === contactId) || null;
  };

  const getProductName = (productId: string | null) => {
    if (!productId) return '';
    const product = products.find((p: Product) => p.id === productId);
    return product?.name || '';
  };

  const getSelectedProductName = () => {
    if (!itemForm.product_id) return '';
    return getProductName(itemForm.product_id);
  };

  const handleSelectProduct = (productId: string) => {
    const selected = products.find((p: Product) => p.id === productId) || null;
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

  const recalculateQuoteTotal = async (quoteId: string) => {
    try {
      // Get current items from cache or fetch
      const { fetchQuoteItems } = await import('../../services/quotes');
      const items = await fetchQuoteItems(quoteId);
      const total = items.reduce((sum, item) => sum + item.line_total, 0);
      await updateQuoteMutation.mutateAsync({ id: quoteId, updates: { total_amount: total } });
    } catch (error) {
      console.error('Error recalculating quote total:', error);
    }
  };

  const openItemsModal = (quote: Quote) => {
    // Prevent regular users from editing items of approved or rejected quotes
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

    // Prevent regular users from adding items to approved or rejected quotes
    const quote = quotes.find((q: Quote) => q.id === editingId);
    if (quote && !canApproveQuotes && (quote.status === 'approved' || quote.status === 'rejected')) {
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

    // Check for duplicate product if a product is selected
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

    // Prevent regular users from deleting items from approved or rejected quotes
    const quote = quotes.find((q: Quote) => q.id === editingId);
    if (quote && !canApproveQuotes && (quote.status === 'approved' || quote.status === 'rejected')) {
      Alert.alert(
        t('common.error') || 'Error',
        t('quotes.cannotEditApprovedOrRejected') || 'You cannot edit quotes that are approved or rejected'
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
        await deleteQuoteItemMutation.mutateAsync({ id: item.id, quoteId: quoteIdForCallbacks });
        return { error: null };
      },
      onAfterDelete: async () => {
        console.log('onAfterDelete: Recalculating total for quote:', quoteIdForCallbacks);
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
    // All users start with draft status
    setForm({ company_id: '', contact_id: '', total_amount: '', status: 'draft', quote_date: todayYmd, expiry_date: '', currency: 'SAR', lost_reason: '' });
    setModalVisible(true);
  };

  const [currentQuote, setCurrentQuote] = useState<Quote | null>(null);
  const [approvalComment, setApprovalComment] = useState('');
  const [showApprovalModal, setShowApprovalModal] = useState<'approve' | 'reject' | 'request_changes' | null>(null);

  const openEdit = (quote: Quote) => {
    // Prevent regular users from editing approved or rejected quotes
    if (!canApproveQuotes && (quote.status === 'approved' || quote.status === 'rejected')) {
      Alert.alert(
        t('common.error') || 'Error',
        t('quotes.cannotEditApprovedOrRejected') || 'You cannot edit quotes that are approved or rejected'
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
    });
    setApprovalComment('');
    setShowApprovalModal(null);
    setModalVisible(true);
  };

  const handleExportPdf = async (quote: Quote) => {
    setExportingId(quote.id);
    try {
      const { fetchQuoteItems } = await import('../../services/quotes');
      const items = (await fetchQuoteItems(quote.id)).map((it) => ({
        ...it,
        description: getProductName(it.product_id) || it.description,
      }));

      // Build watermark text if quote is not approved
      let watermarkText: string | undefined;
      if (quote.status !== 'approved') {
        // Fetch creator name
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

        // Get exporter name (current user)
        const exporterName = appUser?.full_name || user?.email || 'Unknown';

        watermarkText = `Created by: ${creatorName} — Exported by: ${exporterName}`;
      }

      const pdfParams = {
        quote,
        company: companies.find((c) => c.id === quote.company_id) || null,
        contact: getContact(quote.contact_id),
        items,
      };

      // Web: open a dedicated preview tab (so it's not the app UI), then user can Print/Save as PDF
      if (Platform.OS === 'web') {
        const { html, fileName } = buildQuotePdfHtml(pdfParams, {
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
  };

  const handleDeleteQuote = (quote: Quote) => {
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
  };

  const handleSave = async () => {
    console.log('handleSave called yes');
    if (!form.company_id) {
      Alert.alert(
        t('common.error') || 'Error',
        t('contacts.companyRequired') || 'Company is required'
      );
      return;
    }

    // Prevent regular users from saving approved or rejected quotes
    if (editingId && !canApproveQuotes && currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected')) {
      Alert.alert(
        t('common.error') || 'Error',
        t('quotes.cannotEditApprovedOrRejected') || 'You cannot edit quotes that are approved or rejected'
      );
      return;
    }

    const saving = isCreating || isUpdating;
    try {
      console.log('handleSave called yes 2');
      let finalStatus = form.status;

      // For non-approvers creating new quotes, allow draft, sent, or pending_approval
      if (!editingId && !canApproveQuotes) {
        if (!['draft', 'sent', 'pending_approval'].includes(finalStatus)) {
          Alert.alert(
            t('common.error') || 'Error',
            t('quotes.invalidStatusForNew') || 'You can only set status to "draft", "sent", or "pending approval"'
          );
          return;
        }
      }

      // For non-approvers editing quotes, only allow draft -> sent or pending_approval
      if (editingId && !canApproveQuotes) {
        const currentQuoteStatus = currentQuote?.status || 'draft';
        // Only allow changing from draft to sent or pending_approval
        if (currentQuoteStatus === 'draft' && !['draft', 'sent', 'pending_approval'].includes(finalStatus)) {
          Alert.alert(
            t('common.error') || 'Error',
            t('quotes.invalidStatusChange') || 'You can only change status to "sent" or "pending approval"'
          );
          return;
        }
        // If not draft, don't allow status change
        if (currentQuoteStatus !== 'draft' && finalStatus !== currentQuoteStatus) {
          Alert.alert(
            t('common.error') || 'Error',
            t('quotes.cannotChangeStatus') || 'You cannot change the status of this quote'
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
        created_by: user?.id || null,
        reviewed_by: null,
        reviewed_at: null,
        review_comment: null,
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

  // Handle approval actions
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

  return (
    <ScreenShell>
      {/* Stunning Header */}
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

      {/* Quick Stats Banner */}
      <QuoteStats />

      {/* Filters */}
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

      {/* Desktop Table Header */}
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
                {/* Decorative background */}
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
        renderItem={({ item: q, index }) => {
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
                onPress={() => openEdit(q)}
              >
                {isSmallScreen ? (
                  // Mobile Card Layout - Compact & Clean
                  <>
                    {/* Top accent bar */}
                    <View style={[styles.mobileCardAccent, { backgroundColor: statusConfig.gradient[0] }]} />

                    <View style={styles.mobileCardContent}>
                      {/* Top Row: Avatar + Info + Amount */}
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

                      {/* Meta Row: Dates */}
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

                      {/* Actions Row */}
                      <View style={styles.mobileActions}>
                        <TouchableOpacity
                          style={[styles.mobileBtn, { backgroundColor: `${ACCENT.teal}15` }]}
                          onPress={(e) => {
                            e.stopPropagation?.();
                            handleExportPdf(q);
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
                            handleDeleteQuote(q);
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
                  // Desktop Table Row - Premium Design
                  <>
                    {/* Card accent line */}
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
                          handleExportPdf(q);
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
                          handleDeleteQuote(q);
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
        }}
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
                  !canApproveQuotes && editingId && currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected') && { opacity: 0.5 },
                ]}
                onPress={() => {
                  if (!canApproveQuotes && editingId && currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected')) {
                    return;
                  }
                  setCompanyPickerVisible(true);
                }}
                disabled={!canApproveQuotes && !!editingId && !!currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected')}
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
                  !canApproveQuotes && editingId && currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected') && { opacity: 0.5 },
                ]}
                onPress={() => {
                  if (!canApproveQuotes && editingId && currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected')) {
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
                disabled={!canApproveQuotes && !!editingId && !!currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected')}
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

            {/* Show review comment if quote was reviewed */}
            {editingId && currentQuote?.review_comment && (
              <View style={[styles.modalField, { backgroundColor: colors.cardBg, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.cardBorder }]}>
                <Text style={[styles.modalLabel, { color: colors.textMuted, marginBottom: 8 }]}>
                  {currentQuote.status === 'rejected'
                    ? (t('quotes.rejectionReason') || 'Rejection Reason')
                    : (t('quotes.requestedChanges') || 'Requested Changes')}
                </Text>
                <Text style={[styles.dropdownText, { color: colors.textPrimary }]}>
                  {currentQuote.review_comment}
                </Text>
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
                    !canApproveQuotes && editingId && currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected') && { opacity: 0.5 },
                  ]}
                  placeholder={t('quotes.modal.lostReasonPlaceholder') || 'Enter reason for losing this quote'}
                  placeholderTextColor="#6b7280"
                  value={form.lost_reason}
                  onChangeText={(text) => {
                    if (!canApproveQuotes && editingId && currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected')) {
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

            {/* Hide Total Amount on Add; show on Edit/View */}
            {editingId && (
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('quotes.modal.total') || 'Total Amount'}
                </Text>
                <TextInput
                  style={[
                    styles.modalInput,
                    { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                    !canApproveQuotes && editingId && currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected') && { opacity: 0.5 },
                  ]}
                  placeholder="24000"
                  placeholderTextColor="#6b7280"
                  value={form.total_amount}
                  onChangeText={(text) => {
                    if (!canApproveQuotes && editingId && currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected')) {
                      return;
                    }
                    setForm((f) => ({ ...f, total_amount: text }));
                  }}
                  keyboardType="numeric"
                  editable={canApproveQuotes || !editingId || !currentQuote || (currentQuote.status !== 'approved' && currentQuote.status !== 'rejected')}
                />
              </View>
            )}

            {/* Status picker - show for all users */}
            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                {t('quotes.modal.status') || 'Status'}
              </Text>
              <TouchableOpacity
                style={[
                  styles.modalInput,
                  styles.dropdownButton,
                  { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                  !canApproveQuotes && editingId && currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected') && { opacity: 0.5 },
                ]}
                onPress={() => {
                  if (!canApproveQuotes && editingId && currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected')) {
                    return;
                  }
                  setStatusPickerVisible(true);
                }}
                disabled={!canApproveQuotes && !!editingId && !!currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected')}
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
              {!canApproveQuotes && !editingId && (
                <Text style={[styles.modalHint, { color: colors.textMuted }]}>
                  {t('quotes.userStatusHintNew') || 'You can set status to "draft", "sent", or "pending approval"'}
                </Text>
              )}
              {!canApproveQuotes && editingId && (
                <Text style={[styles.modalHint, { color: colors.textMuted }]}>
                  {t('quotes.userStatusHint') || 'You can only change status to "sent" or "pending approval"'}
                </Text>
              )}
            </View>

            {/* Approval actions for approvers */}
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

            {/* Resubmit button for creators when changes are requested */}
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
                if (!canApproveQuotes && editingId && currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected')) {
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
                !canApproveQuotes && editingId && currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected') && { opacity: 0.5 },
              ]}
              textStyle={{ color: colors.textPrimary }}
              placeholderColor="#6b7280"
              editable={canApproveQuotes || !editingId || !currentQuote || (currentQuote.status !== 'approved' && currentQuote.status !== 'rejected')}
            />

            <DatePickerField
              label={t('quotes.modal.expiryDate') || 'Expiry Date'}
              value={form.expiry_date || ''}
              onChange={(date) => {
                if (!canApproveQuotes && editingId && currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected')) {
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
                !canApproveQuotes && editingId && currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected') && { opacity: 0.5 },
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
                  !canApproveQuotes && editingId && currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected') && { opacity: 0.5 },
                ]}
                onPress={() => {
                  if (!canApproveQuotes && editingId && currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected')) {
                    return;
                  }
                  setCurrencyPickerVisible(true);
                }}
                disabled={!canApproveQuotes && !!editingId && !!currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected')}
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
                    !canApproveQuotes && editingId && currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected') && { opacity: 0.5 },
                  ]}
                  onPress={() => {
                    if (!canApproveQuotes && editingId && currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected')) {
                      return;
                    }
                    setModalVisible(false);
                    openItemsModal(quotes.find((q: Quote) => q.id === editingId)!);
                  }}
                  disabled={!canApproveQuotes && !!editingId && !!currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected')}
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
                  ((isCreating || isUpdating) || (!canApproveQuotes && !!editingId && !!currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected'))) && { opacity: 0.6 },
                ]}
                onPress={handleSave}
                disabled={(isCreating || isUpdating) || (!canApproveQuotes && !!editingId && !!currentQuote && (currentQuote.status === 'approved' || currentQuote.status === 'rejected'))}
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
                          opacity: pressed ? 0.7 : (!canApproveQuotes && editingId && quotes.find((q: Quote) => q.id === editingId) && (quotes.find((q: Quote) => q.id === editingId)!.status === 'approved' || quotes.find((q: Quote) => q.id === editingId)!.status === 'rejected')) ? 0.5 : 1,
                        },
                      ]}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      disabled={!canApproveQuotes && !!editingId && !!quotes.find((q: Quote) => q.id === editingId) && (quotes.find((q: Quote) => q.id === editingId)!.status === 'approved' || quotes.find((q: Quote) => q.id === editingId)!.status === 'rejected')}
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
                style={[
                  styles.modalButton,
                  styles.modalButtonPrimary,
                  !canApproveQuotes && editingId && quotes.find((q: Quote) => q.id === editingId) && (quotes.find((q: Quote) => q.id === editingId)!.status === 'approved' || quotes.find((q: Quote) => q.id === editingId)!.status === 'rejected') && { opacity: 0.6 },
                ]}
                onPress={handleSaveItem}
                disabled={!canApproveQuotes && !!editingId && !!quotes.find((q: Quote) => q.id === editingId) && (quotes.find((q: Quote) => q.id === editingId)!.status === 'approved' || quotes.find((q: Quote) => q.id === editingId)!.status === 'rejected')}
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
        presentationStyle="overFullScreen"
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
                companies.map((company: Company) => (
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

      {/* Contact Picker Modal */}
      <Modal
        transparent
        visible={contactPickerVisible}
        animationType="slide"
        onRequestClose={() => setContactPickerVisible(false)}
        presentationStyle="overFullScreen"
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
                {t('quotes.modal.contact') || 'Select Contact'}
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
                  { borderBottomColor: colors.cardBorder },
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
                    {t('contacts.noContacts') || 'No contacts available'}
                  </Text>
                </View>
              ) : (
                getFilteredContacts().map((contact: Contact) => (
                  <TouchableOpacity
                    key={contact.id}
                    style={[
                      styles.pickerItem,
                      form.contact_id === contact.id && styles.pickerItemSelected,
                      { borderBottomColor: colors.cardBorder },
                    ]}
                    onPress={() => {
                      setForm((f) => ({ ...f, contact_id: contact.id }));
                      setContactPickerVisible(false);
                    }}
                  >
                    <Text style={[styles.pickerItemText, { color: colors.textPrimary }]}>
                      {`${contact.first_name} ${contact.last_name || ''}`.trim() || contact.email || contact.phone || 'Contact'}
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

      {/* Product Picker Modal (for Quote Items) */}
      <Modal
        transparent
        visible={productPickerVisible}
        animationType="slide"
        onRequestClose={() => setProductPickerVisible(false)}
        presentationStyle="overFullScreen"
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
                products.map((p: Product) => (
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
        presentationStyle="overFullScreen"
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
        presentationStyle="overFullScreen"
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
              {(() => {
                // For non-approvers, only show draft, sent, and pending_approval
                const currentQuoteStatus = currentQuote?.status || 'draft';
                let availableStatuses = ['draft', 'sent', 'pending_approval', 'changes_requested', 'approved', 'rejected'];

                if (!canApproveQuotes) {
                  // Non-approvers can only see and select: draft, sent, pending_approval
                  availableStatuses = ['draft', 'sent', 'pending_approval'];
                }

                return availableStatuses.map((status) => {
                  // For non-approvers editing, disable statuses that are not allowed
                  const isDisabled = !canApproveQuotes && !!editingId &&
                    currentQuoteStatus !== 'draft' && status !== currentQuoteStatus;

                  return (
                    <TouchableOpacity
                      key={status}
                      style={[
                        styles.pickerItem,
                        form.status === status && styles.pickerItemSelected,
                        { borderBottomColor: colors.cardBorder },
                        isDisabled && { opacity: 0.5 },
                      ]}
                      onPress={() => {
                        // Only allow approvers to set approval-related statuses
                        if (!canApproveQuotes && ['approved', 'rejected', 'changes_requested'].includes(status)) {
                          return;
                        }
                        // For non-approvers editing, only allow changing from draft
                        if (!canApproveQuotes && editingId && currentQuoteStatus !== 'draft') {
                          if (status !== currentQuoteStatus) {
                            Alert.alert(
                              t('common.error') || 'Error',
                              t('quotes.cannotChangeStatus') || 'You can only change status from "draft" to "sent" or "pending approval"'
                            );
                            return;
                          }
                        }
                        setForm((f) => ({ ...f, status }));
                        setStatusPickerVisible(false);
                      }}
                      disabled={isDisabled}
                    >
                      <Text style={[
                        styles.pickerItemText,
                        {
                          color: isDisabled ? colors.textMuted : colors.textPrimary,
                          textTransform: 'capitalize'
                        }
                      ]}>
                        {status.replace('_', ' ')}
                      </Text>
                      {form.status === status && (
                        <Ionicons name="checkmark" size={20} color={colors.primary} />
                      )}
                    </TouchableOpacity>
                  );
                });
              })()}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Approval Comment Modal */}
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
                style={[styles.modalButton, styles.modalButtonSecondary]}
                onPress={() => {
                  setShowApprovalModal(null);
                  setApprovalComment('');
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

const styles = StyleSheet.create({
  // ========== HEADER ==========
  header: {
    marginBottom: 10,
    paddingHorizontal: 16,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIconWrapper: {
    position: 'relative',
  },
  headerIconGradient: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerIconGlow: {
    position: 'absolute',
    top: 4,
    left: 4,
    right: 4,
    bottom: -4,
    borderRadius: 12,
    opacity: 0.25,
    zIndex: -1,
  },
  headerTitleContainer: {
    gap: 1,
  },
  headerSubtitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  onlineDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  filterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  filterBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '700',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  count: {
    fontSize: 12,
    fontWeight: '500',
  },

  // ========== STATS BANNER ==========
  statsContainer: {
    marginBottom: 12,
    marginHorizontal: 16,
  },
  statsGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  statIconBg: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  statLabel: {
    fontSize: 9,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.2,
    opacity: 0.7,
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(107, 114, 128, 0.15)',
    marginHorizontal: 8,
  },

  // ========== TABLE HEADER ==========
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    marginHorizontal: 16,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  colHeader: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },

  // ========== LIST ==========
  listContent: {
    flexGrow: 1,
    paddingBottom: 24,
    paddingHorizontal: 16,
    gap: 10,
  },
  emptyScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },

  // ========== CARD ==========
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    paddingLeft: 0,
    paddingRight: 16,
    paddingVertical: 14,
    borderWidth: 1,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
      },
      android: {
        elevation: 3,
      },
      web: {
        transition: 'all 0.15s ease',
      },
    }),
  },
  cardAccent: {
    width: 4,
    height: '70%',
    borderRadius: 2,
    marginRight: 12,
    marginLeft: 4,
  },

  // ========== MOBILE CARD ==========
  mobileCard: {
    flexDirection: 'column',
    padding: 0,
    borderRadius: 16,
    overflow: 'hidden',
  },
  mobileCardAccent: {
    height: 3,
    width: '100%',
  },
  mobileCardContent: {
    padding: 14,
    gap: 12,
  },
  mobileCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  mobileAvatar: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileAvatarText: {
    fontSize: 18,
    fontWeight: '800',
  },
  mobileInfo: {
    flex: 1,
    gap: 3,
  },
  mobileCompanyName: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  mobileContactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  mobileContactName: {
    fontSize: 12,
    fontWeight: '500',
  },
  mobileAmountCol: {
    alignItems: 'flex-end',
    gap: 6,
  },
  mobileAmount: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  mobileMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 10,
  },
  mobileMetaGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  mobileMetaDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    opacity: 0.4,
  },
  mobileMetaText: {
    fontSize: 12,
    fontWeight: '500',
  },
  mobileActions: {
    flexDirection: 'row',
    gap: 8,
  },
  mobileBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  mobileBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },

  // Legacy (keep for desktop compatibility)
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  contactText: {
    fontSize: 12,
    fontWeight: '500',
  },

  // ========== TYPOGRAPHY ==========
  name: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  meta: {
    fontSize: 12,
    marginTop: 2,
  },
  dateText: {
    fontSize: 13,
    fontWeight: '500',
  },
  amountText: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.5,
  },

  // ========== STATUS BADGE ==========
  statusBadgeWrapper: {
    alignSelf: 'flex-start',
  },
  statusBadgeSmall: {},
  statusBadgeGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 16,
  },
  statusBadgeGradientSmall: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    gap: 3,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.2,
  },
  statusBadgeTextSmall: {
    fontSize: 9,
  },

  // ========== DESKTOP ==========
  desktopCompanyCell: {
    flex: 1.8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  desktopCompanyInitial: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  desktopCompanyInitialText: {
    fontSize: 16,
    fontWeight: '800',
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 16,
  },
  actionBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportButton: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButton: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ========== ADD BUTTON ==========
  addButton: {
    borderRadius: 12,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#14b8a6',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.25,
        shadowRadius: 6,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  addButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 12,
    paddingRight: 14,
    paddingVertical: 10,
  },
  addButtonIcon: {
    width: 22,
    height: 22,
    borderRadius: 7,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },

  // ========== SKELETON LOADER ==========
  skeletonContainer: {
    gap: 12,
    paddingHorizontal: 16,
  },
  skeletonCard: {
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
  },
  skeletonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  skeletonAvatar: {
    width: 48,
    height: 48,
    borderRadius: 14,
  },
  skeletonTextContainer: {
    flex: 1,
    gap: 8,
  },
  skeletonTextLong: {
    height: 14,
    borderRadius: 7,
    width: '70%',
  },
  skeletonTextShort: {
    height: 12,
    borderRadius: 6,
    width: '40%',
  },
  skeletonFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  skeletonBadge: {
    width: 70,
    height: 26,
    borderRadius: 13,
  },
  skeletonAmount: {
    width: 90,
    height: 20,
    borderRadius: 10,
  },

  // ========== EMPTY STATE ==========
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyStateCard: {
    alignItems: 'center',
    padding: 40,
    borderRadius: 28,
    borderWidth: 1.5,
    maxWidth: 360,
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  emptyDecoration: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  emptyDecoCircle1: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
  },
  emptyDecoCircle2: {
    position: 'absolute',
    bottom: -60,
    left: -60,
    width: 200,
    height: 200,
    borderRadius: 100,
  },
  emptyIconWrapper: {
    position: 'relative',
    marginBottom: 24,
  },
  emptyIconGradient: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconRing: {
    position: 'absolute',
    top: -8,
    left: -8,
    right: -8,
    bottom: -8,
    borderRadius: 32,
    borderWidth: 2,
    borderStyle: 'dashed',
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 10,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 260,
  },
  emptyStateButton: {
    marginTop: 28,
    borderRadius: 16,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#14b8a6',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.35,
        shadowRadius: 12,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  emptyStateButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  emptyStateButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  emptyHints: {
    flexDirection: 'row',
    gap: 20,
    marginTop: 32,
  },
  emptyHintItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  emptyHintText: {
    fontSize: 12,
    fontWeight: '500',
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 32,
    borderRadius: 20,
    gap: 16,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '500',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({
      web: {
        backdropFilter: 'blur(8px)',
      },
    }),
  },
  modalCard: {
    width: 360,
    maxWidth: '90%',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 20 },
        shadowOpacity: 0.4,
        shadowRadius: 30,
      },
      android: {
        elevation: 25,
      },
      web: {
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
      },
    }),
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 20,
    letterSpacing: -0.3,
  },
  modalField: {
    marginBottom: 16,
  },
  modalLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  modalInput: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalHint: {
    fontSize: 11,
    marginTop: 6,
    fontStyle: 'italic',
    opacity: 0.7,
  },
  dropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 12,
  },
  dropdownText: {
    flex: 1,
    fontSize: 14,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 20,
    gap: 10,
  },
  modalButton: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    minWidth: 80,
    alignItems: 'center',
  },
  modalButtonSecondary: {
    borderWidth: 1,
  },
  modalButtonSecondaryText: {
    fontSize: 14,
    fontWeight: '600',
  },
  modalButtonPrimary: {
    backgroundColor: '#4f46e5',
  },
  modalButtonPrimaryText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  footerLoader: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  modalButtonTertiary: {
    borderWidth: 1,
  },
  modalButtonTertiaryText: {
    fontSize: 14,
    fontWeight: '600',
  },
  itemsModalCard: {
    width: 400,
    maxWidth: '95%',
    maxHeight: '90%',
  },
  itemsModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(107, 114, 128, 0.2)',
  },
  itemsList: {
    maxHeight: 320,
    marginBottom: 20,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    justifyContent: 'space-between',
  },
  itemCardContent: {
    flex: 1,
    marginRight: 12,
  },
  itemName: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  itemMeta: {
    fontSize: 12,
    marginTop: 4,
    opacity: 0.8,
  },
  itemTotal: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 6,
  },
  deleteItemButton: {
    padding: 10,
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
  },
  itemForm: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(107, 114, 128, 0.2)',
    paddingTop: 20,
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
    ...Platform.select({
      web: {
        backdropFilter: 'blur(4px)',
      },
    }),
  },
  pickerContainer: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    maxHeight: '75%',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -10 },
        shadowOpacity: 0.25,
        shadowRadius: 20,
      },
      android: {
        elevation: 20,
      },
    }),
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  pickerTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  pickerList: {
    maxHeight: 420,
  },
  pickerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
  },
  pickerItemSelected: {
    backgroundColor: 'rgba(79, 70, 229, 0.12)',
  },
  pickerItemText: {
    fontSize: 15,
    fontWeight: '500',
  },
  pickerEmpty: {
    padding: 48,
    alignItems: 'center',
  },
  pickerEmptyText: {
    fontSize: 14,
  },
});


