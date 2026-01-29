import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, ScrollView, Modal, TextInput, TouchableOpacity, Pressable, ActivityIndicator, Alert, RefreshControl, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ScreenShell from '../../components/ScreenShell';
import FadeInUp from '../../components/FadeInUp';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../state/ThemeContext';
import { Product, ProductCategory } from '../../types/database';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { useConfirmDeleteWithUndo } from '../../hooks/useConfirmDeleteWithUndo';
import TableFilter, { TableFilterState } from '../../components/TableFilter';
import FilterModal from '../../components/FilterModal';
import { formatDateDisplay } from '../../utils/dateHelpers';
import { useResponsive } from '../../utils/responsive';
import { ACCENT, getInitial } from '../../styles/designSystem';
import { useProductsQuery, useProductCategoriesQuery } from '../../queries/products/queries';
import { useCreateProduct, useUpdateProduct, useDeleteProduct } from '../../queries/products/mutations';

// Skeleton Card Component
const SkeletonCard = ({ colors }: { colors: any }) => (
  <View style={[styles.card, styles.mobileCard, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
    <View style={[styles.mobileCardAccent, { backgroundColor: colors.cardBorder }]} />
    <View style={styles.mobileCardContent}>
      <View style={styles.mobileCardRow}>
        <View style={[styles.mobileAvatar, { backgroundColor: colors.cardBorder }]} />
        <View style={styles.mobileInfo}>
          <View style={[{ width: '70%', height: 14, borderRadius: 7, backgroundColor: colors.cardBorder }]} />
          <View style={[{ width: '40%', height: 10, borderRadius: 5, backgroundColor: colors.cardBorder, marginTop: 6 }]} />
        </View>
        <View style={[{ width: 70, height: 24, borderRadius: 12, backgroundColor: colors.cardBorder }]} />
      </View>
    </View>
  </View>
);

export default function ProductsScreen() {
  const [filters, setFilters] = useState<TableFilterState>({
    search: '',
    fromDate: '',
    toDate: '',
  });

  const {
    data: productsData,
    isLoading: loading,
    isFetchingNextPage: loadingMore,
    hasNextPage: hasMore,
    fetchNextPage,
    refetch
  } = useProductsQuery(filters);

  // Flatten pages from infinite query
  const products = productsData?.pages.flatMap(page => page.data) ?? [];
  const totalCount = productsData?.pages[0]?.count ?? null;

  const { data: categoriesData = [] } = useProductCategoriesQuery();
  const categories = categoriesData || [];

  const createProductMutation = useCreateProduct();
  const updateProductMutation = useUpdateProduct();
  const deleteProductMutation = useDeleteProduct();

  const isCreating = createProductMutation.isPending;
  const isUpdating = updateProductMutation.isPending;
  const isDeleting = deleteProductMutation.isPending;
  const { appUser } = useAuth();

  // React Query handles refetching automatically, no need for useFocusEffect
  const { showError } = useToast();
  const { confirmDeleteWithUndo } = useConfirmDeleteWithUndo();
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [categoryPickerVisible, setCategoryPickerVisible] = useState(false);
  const [currencyPickerVisible, setCurrencyPickerVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [form, setForm] = useState({
    name: '',
    sku: '',
    category_id: '',
    base_price: '',
    currency: 'SAR',
  });

  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const { shouldUseMobileFilter, isSmallScreen } = useResponsive();
  const currencyOptions = ['SAR', 'USD'];
  const isAdmin = appUser?.role === 'admin' || appUser?.role === 'super-admin';
  const activeFilterCount = [filters.search.trim() !== '', filters.fromDate !== '', filters.toDate !== ''].filter(Boolean).length;

  const getCategoryName = (categoryId: number | null) => {
    if (!categoryId) return '';
    const category = categories.find((c: ProductCategory) => c.id === categoryId);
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
    setForm({ name: '', sku: '', category_id: '', base_price: '', currency: 'SAR' });
    setModalVisible(true);
  };

  const openEdit = (product: Product) => {
    setEditingId(product.id);
    setForm({
      name: product.name,
      sku: product.sku || '',
      category_id: product.category_id?.toString() || '',
      base_price: product.base_price?.toString() || '',
      currency: product.currency || 'SAR',
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      Alert.alert(t('common.error') || 'Error', t('products.nameRequired') || 'Product name is required');
      return;
    }

    try {
      const data = {
        name: form.name.trim(),
        sku: form.sku?.trim() || null,
        category_id: form.category_id ? parseInt(form.category_id) : null,
        base_price: form.base_price ? parseFloat(form.base_price) : null,
        currency: form.currency || 'SAR',
        is_active: true,
      };

      if (editingId) {
        await updateProductMutation.mutateAsync({ id: editingId, updates: data });
        setModalVisible(false);
      } else {
        await createProductMutation.mutateAsync(data);
        setModalVisible(false);
      }
    } catch (error: any) {
      showError(error.message || 'An error occurred');
    }
  };

  const handleDelete = (product: Product) => {
    if (!isAdmin) return;

    confirmDeleteWithUndo({
      confirmTitle: t('common.delete') || 'Delete',
      confirmMessage: t('products.deleteConfirm') || `Are you sure you want to delete ${product.name}?`,
      cancelLabel: t('common.cancel') || 'Cancel',
      confirmLabel: t('common.delete') || 'Delete',
      successMessage: t('products.deleted') || 'Product deleted',
      undoSuccessMessage: t('products.restored') || 'Product restored',
      deleteAction: async () => {
        await deleteProductMutation.mutateAsync(product.id);
        return { error: null };
      },
      restoreAction: async () => {
        await createProductMutation.mutateAsync({
          name: product.name,
          sku: product.sku,
          category_id: product.category_id,
          base_price: product.base_price,
          currency: product.currency,
          is_active: product.is_active,
        });
        return { error: null };
      },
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

  const handleApplyFilter = (newFilters: TableFilterState) => {
    setFilters(newFilters);
  };

  const handleClearFilter = () => {
    const cleared = { search: '', fromDate: '', toDate: '' };
    setFilters(cleared);
  };

  const formatPrice = (price: number | null, currency: string | null) => {
    if (!price) return '-';
    return `${currency || 'SAR'} ${Number(price).toLocaleString()}`;
  };

  return (
    <ScreenShell>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerTitleRow}>
            <View style={styles.headerIconWrapper}>
              <LinearGradient
                colors={[ACCENT.emerald, ACCENT.emeraldDark]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.headerIconGradient}
              >
                <Ionicons name="cube" size={20} color="#ffffff" />
              </LinearGradient>
              <LinearGradient colors={[ACCENT.emerald, ACCENT.emeraldDark]} style={styles.headerIconGlow} />
            </View>
            <View style={styles.headerTitleContainer}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>{t('products.title')}</Text>
              <View style={styles.headerSubtitle}>
                <View style={[styles.onlineDot, { backgroundColor: ACCENT.emerald }]} />
                <Text style={[styles.count, { color: colors.textMuted }]}>{t('products.countLabel', { count: totalCount ?? products.length })}</Text>
              </View>
            </View>
          </View>

          <View style={styles.headerActions}>
            {shouldUseMobileFilter && (
              <TouchableOpacity
                style={[styles.filterButton, { borderColor: colors.cardBorder, backgroundColor: colors.cardBg }]}
                onPress={() => setFilterModalVisible(true)}
              >
                <Ionicons name="funnel-outline" size={18} color={colors.textPrimary} />
                {activeFilterCount > 0 && (
                  <LinearGradient colors={[ACCENT.emerald, ACCENT.emeraldDark]} style={styles.filterBadge}>
                    <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
                  </LinearGradient>
                )}
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.addButton} onPress={openAdd} activeOpacity={0.85}>
              <LinearGradient colors={[ACCENT.emerald, ACCENT.emeraldDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.addButtonGradient}>
                <View style={styles.addButtonIcon}><Ionicons name="add" size={16} color="#ffffff" /></View>
                <Text style={styles.addButtonText}>{t('products.add')}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Filter */}
      {shouldUseMobileFilter ? (
        <FilterModal visible={filterModalVisible} onClose={() => setFilterModalVisible(false)} onApply={handleApplyFilter} onReset={handleClearFilter} initialFilters={filters} />
      ) : (
        <TableFilter onApply={handleApplyFilter} onClear={handleClearFilter} initialFilters={filters} />
      )}

      {/* Desktop Table Header */}
      {!isSmallScreen && (
        <View style={[styles.tableHeader, { backgroundColor: `${colors.textPrimary}05` }]}>
          <Text style={[styles.colHeader, { flex: 2, color: colors.textMuted }]}>{t('products.table.name')}</Text>
          <Text style={[styles.colHeader, { flex: 1, color: colors.textMuted }]}>{t('products.table.category')}</Text>
          <Text style={[styles.colHeader, { flex: 1, color: colors.textMuted }]}>{t('products.table.createdAt') || 'Created'}</Text>
          <Text style={[styles.colHeader, { flex: 1, color: colors.textMuted }]}>{t('products.table.updatedAt') || 'Updated'}</Text>
          <Text style={[styles.colHeader, { flex: 1, color: colors.textMuted, textAlign: 'right' }]}>{t('products.table.price')}</Text>
        </View>
      )}

      {/* List */}
      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        style={{ flex: 1 }}
        contentContainerStyle={[styles.listContent, products.length === 0 && !loading && styles.emptyScrollContent]}
        alwaysBounceVertical
        overScrollMode="always"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} colors={[colors.primary]} />}
        onEndReached={() => { if (hasMore && !loadingMore && !loading) fetchNextPage(); }}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          loading ? (
            <View style={styles.skeletonContainer}>
              {[...Array(4)].map((_, i) => (<FadeInUp key={i} delay={i * 80}><SkeletonCard colors={colors} /></FadeInUp>))}
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <View style={[styles.emptyStateCard, { backgroundColor: colors.cardBg, borderColor: `${ACCENT.emerald}20` }]}>
                <View style={styles.emptyDecoration}>
                  <View style={[styles.emptyDecoCircle1, { backgroundColor: `${ACCENT.emerald}08` }]} />
                  <View style={[styles.emptyDecoCircle2, { backgroundColor: `${ACCENT.teal}06` }]} />
                </View>
                <View style={styles.emptyIconWrapper}>
                  <LinearGradient colors={[`${ACCENT.emerald}20`, `${ACCENT.teal}15`]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.emptyIconGradient}>
                    <Ionicons name="cube-outline" size={40} color={ACCENT.emerald} />
                  </LinearGradient>
                  <View style={[styles.emptyIconRing, { borderColor: `${ACCENT.emerald}30` }]} />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>{t('products.noProductsTitle') || 'No Products Yet'}</Text>
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>{t('products.noProductsDescription') || 'Start adding products to manage\nyour inventory and pricing'}</Text>
                <TouchableOpacity style={styles.emptyStateButton} onPress={openAdd} activeOpacity={0.9}>
                  <LinearGradient colors={[ACCENT.emerald, ACCENT.emeraldDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.emptyStateButtonGradient}>
                    <Ionicons name="add-circle" size={20} color="#ffffff" />
                    <Text style={styles.emptyStateButtonText}>{t('products.addFirst') || 'Add Your First Product'}</Text>
                  </LinearGradient>
                </TouchableOpacity>
                <View style={styles.emptyHints}>
                  <View style={styles.emptyHintItem}>
                    <Ionicons name="pricetag" size={14} color={ACCENT.amber} />
                    <Text style={[styles.emptyHintText, { color: colors.textMuted }]}>Flexible pricing</Text>
                  </View>
                  <View style={styles.emptyHintItem}>
                    <Ionicons name="layers" size={14} color={ACCENT.violet} />
                    <Text style={[styles.emptyHintText, { color: colors.textMuted }]}>Categories</Text>
                  </View>
                </View>
              </View>
            </View>
          )
        }
        ListFooterComponent={loadingMore ? <View style={styles.footerLoader}><ActivityIndicator size="small" color={ACCENT.emerald} /></View> : null}
        renderItem={({ item: p, index }) => (
          <FadeInUp delay={30 * Math.min(index, 8)}>
            <Pressable
              style={({ pressed }) => [
                styles.card,
                isSmallScreen && styles.mobileCard,
                { backgroundColor: colors.cardBg, borderColor: `${colors.textPrimary}08`, transform: [{ scale: pressed ? 0.985 : 1 }] },
              ]}
              onPress={() => openEdit(p)}
            >
              {isSmallScreen ? (
                <>
                  <View style={[styles.mobileCardAccent, { backgroundColor: ACCENT.emerald }]} />
                  <View style={styles.mobileCardContent}>
                    <View style={styles.mobileCardRow}>
                      <LinearGradient colors={[`${ACCENT.emerald}30`, `${ACCENT.teal}20`]} style={styles.mobileAvatar}>
                        <Ionicons name="cube" size={20} color={ACCENT.emerald} />
                      </LinearGradient>
                      <View style={styles.mobileInfo}>
                        <Text style={[styles.mobileName, { color: colors.textPrimary }]} numberOfLines={1}>{p.name}</Text>
                        {p.sku && (
                          <View style={styles.mobileSubtitleRow}>
                            <Ionicons name="barcode-outline" size={10} color={colors.textMuted} />
                            <Text style={[styles.mobileSubtitle, { color: colors.textMuted }]} numberOfLines={1}>{p.sku}</Text>
                          </View>
                        )}
                      </View>
                      <View style={[styles.priceBadge, { backgroundColor: `${ACCENT.emerald}15` }]}>
                        <Text style={[styles.priceBadgeText, { color: ACCENT.emerald }]}>{formatPrice(p.base_price, p.currency)}</Text>
                      </View>
                    </View>
                    {p.category_id && (
                      <View style={[styles.categoryRow, { backgroundColor: `${colors.textPrimary}04` }]}>
                        <Ionicons name="folder-outline" size={12} color={ACCENT.violet} />
                        <Text style={[styles.categoryText, { color: colors.textSecondary }]} numberOfLines={1}>{getCategoryName(p.category_id) || '-'}</Text>
                      </View>
                    )}
                    <View style={[styles.mobileMeta, { borderTopColor: `${colors.textPrimary}08` }]}>
                      <View style={styles.mobileMetaGroup}>
                        <Ionicons name="calendar-outline" size={12} color={ACCENT.emerald} />
                        <Text style={[styles.mobileMetaText, { color: colors.textMuted }]}>{formatDateDisplay(p.created_at)}</Text>
                      </View>
                      <View style={[styles.mobileMetaDot, { backgroundColor: colors.textMuted }]} />
                      <View style={styles.mobileMetaGroup}>
                        <Ionicons name="sync-outline" size={12} color={ACCENT.teal} />
                        <Text style={[styles.mobileMetaText, { color: colors.textMuted }]}>{formatDateDisplay(p.updated_at)}</Text>
                      </View>
                    </View>
                    {isAdmin && (
                      <View style={styles.mobileActions}>
                        <TouchableOpacity style={[styles.mobileBtn, { backgroundColor: `${ACCENT.rose}12` }]} onPress={(e) => { e.stopPropagation?.(); handleDelete(p); }} activeOpacity={0.7}>
                          <Ionicons name="trash-outline" size={16} color={ACCENT.rose} />
                          <Text style={[styles.mobileBtnText, { color: ACCENT.rose }]}>Delete</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                </>
              ) : (
                <>
                  <View style={[styles.cardAccent, { backgroundColor: ACCENT.emerald }]} />
                  <View style={[styles.desktopCell, { flex: 2 }]}>
                    <LinearGradient colors={[`${ACCENT.emerald}20`, `${ACCENT.teal}12`]} style={styles.desktopAvatar}>
                      <Ionicons name="cube" size={18} color={ACCENT.emerald} />
                    </LinearGradient>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.name, { color: colors.textPrimary, textAlign: 'left' }]} numberOfLines={1}>{p.name}</Text>
                      {p.sku && <Text style={[styles.meta, { color: colors.textMuted }]}>{p.sku}</Text>}
                    </View>
                  </View>
                  <View style={{ flex: 1 }}><Text style={[styles.meta, { color: colors.textMuted }]}>{getCategoryName(p.category_id) || '-'}</Text></View>
                  <View style={{ flex: 1 }}><Text style={[styles.dateText, { color: colors.textSecondary }]}>{formatDateDisplay(p.created_at)}</Text></View>
                  <View style={{ flex: 1 }}><Text style={[styles.dateText, { color: colors.textSecondary }]}>{formatDateDisplay(p.updated_at)}</Text></View>
                  <View style={[styles.actionCell, { justifyContent: 'flex-end' }]}>
                    <View style={[styles.priceBadge, { backgroundColor: `${ACCENT.emerald}15` }]}>
                      <Text style={[styles.priceBadgeText, { color: ACCENT.emerald }]}>{formatPrice(p.base_price, p.currency)}</Text>
                    </View>
                    {isAdmin && (
                      <TouchableOpacity onPress={() => handleDelete(p)} style={[styles.iconButton, { backgroundColor: `${ACCENT.rose}10` }]}>
                        <Ionicons name="trash-outline" size={16} color={ACCENT.rose} />
                      </TouchableOpacity>
                    )}
                  </View>
                </>
              )}
            </Pressable>
          </FadeInUp>
        )}
      />

      {/* Add/Edit Modal */}
      <Modal transparent visible={modalVisible} animationType="fade" onRequestClose={() => setModalVisible(false)}>
        <View style={[styles.modalBackdrop, { backgroundColor: isDark ? 'rgba(0,0,0,0.85)' : 'rgba(0,0,0,0.5)' }]}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>{editingId ? t('products.modal.editTitle') : t('products.modal.addTitle')}</Text>
              <TouchableOpacity style={[styles.modalCloseButton, { backgroundColor: `${colors.textPrimary}10` }]} onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScrollView} showsVerticalScrollIndicator={false}>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('products.modal.name')}</Text>
                <TextInput style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} placeholder={t('products.modal.namePlaceholder')} placeholderTextColor={colors.textMuted} value={form.name} onChangeText={(text) => setForm((f) => ({ ...f, name: text }))} />
              </View>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('products.modal.sku')}</Text>
                <TextInput style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} placeholder={t('products.modal.skuPlaceholder')} placeholderTextColor={colors.textMuted} value={form.sku} onChangeText={(text) => setForm((f) => ({ ...f, sku: text }))} />
              </View>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('products.modal.category')}</Text>
                <TouchableOpacity style={[styles.modalInput, styles.dropdownButton, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} onPress={() => setCategoryPickerVisible(true)}>
                  <Text style={[styles.dropdownText, { color: form.category_id ? colors.textPrimary : colors.textMuted }]}>{form.category_id ? getSelectedCategoryName() : (t('products.modal.categoryPlaceholder') || 'Select Category (Optional)')}</Text>
                  <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('products.modal.price')}</Text>
                <TextInput style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} placeholder={t('products.modal.pricePlaceholder')} placeholderTextColor={colors.textMuted} value={form.base_price} onChangeText={(text) => setForm((f) => ({ ...f, base_price: text }))} keyboardType="decimal-pad" />
              </View>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('products.modal.currency')}</Text>
                <TouchableOpacity style={[styles.modalInput, styles.dropdownButton, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} onPress={() => setCurrencyPickerVisible(true)}>
                  <Text style={[styles.dropdownText, { color: form.currency ? colors.textPrimary : colors.textMuted }]}>{form.currency || 'SAR'}</Text>
                  <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.modalButton, styles.modalButtonSecondary, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} onPress={() => setModalVisible(false)}>
                <Text style={[styles.modalButtonSecondaryText, { color: colors.textPrimary }]}>{t('common.cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, (isCreating || isUpdating) && { opacity: 0.6 }]} onPress={handleSave} disabled={isCreating || isUpdating} activeOpacity={0.85}>
                <LinearGradient colors={[ACCENT.emerald, ACCENT.emeraldDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.modalButtonPrimaryGradient}>
                  {(isCreating || isUpdating) ? <ActivityIndicator size="small" color="#ffffff" /> : <Text style={styles.modalButtonPrimaryText}>{t('common.save')}</Text>}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Currency Picker Modal */}
      <Modal transparent visible={currencyPickerVisible} animationType="slide" onRequestClose={() => setCurrencyPickerVisible(false)} presentationStyle="overFullScreen">
        <View style={[styles.pickerBackdrop, { backgroundColor: isDark ? 'rgba(0,0,0,0.85)' : 'rgba(0,0,0,0.5)' }]}>
          <View style={[styles.pickerContainer, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <View style={[styles.pickerHeader, { borderBottomColor: colors.cardBorder }]}>
              <Text style={[styles.pickerTitle, { color: colors.textPrimary }]}>{t('products.modal.currency') || 'Select Currency'}</Text>
              <TouchableOpacity onPress={() => setCurrencyPickerVisible(false)}><Ionicons name="close" size={24} color={colors.textMuted} /></TouchableOpacity>
            </View>
            <ScrollView style={styles.pickerList}>
              {currencyOptions.map((currency) => (
                <TouchableOpacity key={currency} style={[styles.pickerItem, { borderBottomColor: colors.cardBorder }, form.currency === currency && { backgroundColor: `${ACCENT.emerald}10` }]} onPress={() => { setForm((f) => ({ ...f, currency })); setCurrencyPickerVisible(false); }}>
                  <Text style={[styles.pickerItemText, { color: colors.textPrimary }]}>{currency}</Text>
                  {form.currency === currency && <Ionicons name="checkmark" size={20} color={ACCENT.emerald} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Category Picker Modal */}
      <Modal transparent visible={categoryPickerVisible} animationType="slide" onRequestClose={() => setCategoryPickerVisible(false)} presentationStyle="overFullScreen">
        <View style={[styles.pickerBackdrop, { backgroundColor: isDark ? 'rgba(0,0,0,0.85)' : 'rgba(0,0,0,0.5)' }]}>
          <View style={[styles.pickerContainer, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
            <View style={[styles.pickerHeader, { borderBottomColor: colors.cardBorder }]}>
              <Text style={[styles.pickerTitle, { color: colors.textPrimary }]}>{t('products.modal.category') || 'Select Category'}</Text>
              <TouchableOpacity onPress={() => setCategoryPickerVisible(false)}><Ionicons name="close" size={24} color={colors.textMuted} /></TouchableOpacity>
            </View>
            <ScrollView style={styles.pickerList}>
              <TouchableOpacity style={[styles.pickerItem, { borderBottomColor: colors.cardBorder }, !form.category_id && { backgroundColor: `${ACCENT.emerald}10` }]} onPress={() => handleSelectCategory(null)}>
                <Text style={[styles.pickerItemText, { color: colors.textPrimary }]}>{t('common.none') || 'None (Optional)'}</Text>
                {!form.category_id && <Ionicons name="checkmark" size={20} color={ACCENT.emerald} />}
              </TouchableOpacity>
              {categories.map((category: ProductCategory) => (
                <TouchableOpacity key={category.id} style={[styles.pickerItem, { borderBottomColor: colors.cardBorder }, form.category_id === category.id.toString() && { backgroundColor: `${ACCENT.emerald}10` }]} onPress={() => handleSelectCategory(category.id)}>
                  <Text style={[styles.pickerItemText, { color: colors.textPrimary }]}>{category.name}</Text>
                  {form.category_id === category.id.toString() && <Ionicons name="checkmark" size={20} color={ACCENT.emerald} />}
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
  header: { marginBottom: 10, paddingHorizontal: 16 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerIconWrapper: { position: 'relative' },
  headerIconGradient: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  headerIconGlow: { position: 'absolute', top: 4, left: 4, right: 4, bottom: -4, borderRadius: 12, opacity: 0.25, zIndex: -1 },
  headerTitleContainer: { gap: 1 },
  headerSubtitle: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  onlineDot: { width: 5, height: 5, borderRadius: 3 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 20, fontWeight: '800', letterSpacing: -0.4 },
  count: { fontSize: 12, fontWeight: '500' },
  filterButton: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  filterBadge: { position: 'absolute', top: -4, right: -4, minWidth: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  filterBadgeText: { color: '#ffffff', fontSize: 9, fontWeight: '700' },
  addButton: { borderRadius: 12, overflow: 'hidden', ...Platform.select({ ios: { shadowColor: '#10b981', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.25, shadowRadius: 6 }, android: { elevation: 3 } }) },
  addButtonGradient: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 12, paddingRight: 14, paddingVertical: 10 },
  addButtonIcon: { width: 22, height: 22, borderRadius: 7, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  addButtonText: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
  tableHeader: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 10, marginBottom: 8, borderRadius: 12 },
  colHeader: { fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  listContent: { paddingBottom: 24, paddingHorizontal: 16, gap: 10 },
  emptyScrollContent: { flexGrow: 1, justifyContent: 'center' },
  card: { flexDirection: 'row', alignItems: 'center', borderRadius: 18, paddingLeft: 0, paddingRight: 16, paddingVertical: 14, borderWidth: 1, overflow: 'hidden', ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 12 }, android: { elevation: 3 } }) },
  cardAccent: { width: 4, height: '70%', borderRadius: 2, marginRight: 12, marginLeft: 4 },
  mobileCard: { flexDirection: 'column', padding: 0, borderRadius: 16, overflow: 'hidden' },
  mobileCardAccent: { height: 3, width: '100%' },
  mobileCardContent: { padding: 14, gap: 12 },
  mobileCardRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mobileAvatar: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  mobileInfo: { flex: 1, gap: 3 },
  mobileName: { fontSize: 15, fontWeight: '700', letterSpacing: -0.3 },
  mobileSubtitleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  mobileSubtitle: { fontSize: 12, fontWeight: '500' },
  categoryRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 8 },
  categoryText: { fontSize: 13, fontWeight: '500' },
  mobileMeta: { flexDirection: 'row', alignItems: 'center', paddingTop: 10, borderTopWidth: 1, gap: 10 },
  mobileMetaGroup: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  mobileMetaDot: { width: 3, height: 3, borderRadius: 2, opacity: 0.4 },
  mobileMetaText: { fontSize: 12, fontWeight: '500' },
  mobileActions: { flexDirection: 'row', gap: 8 },
  mobileBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 10 },
  mobileBtnText: { fontSize: 13, fontWeight: '600' },
  desktopCell: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  desktopAvatar: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  actionCell: { flex: 1, alignItems: 'center', flexDirection: 'row', gap: 8 },
  iconButton: { padding: 8, borderRadius: 8 },
  name: { fontSize: 15, fontWeight: '700', letterSpacing: -0.2 },
  meta: { fontSize: 12, marginTop: 2 },
  dateText: { fontSize: 13, fontWeight: '500' },
  priceBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  priceBadgeText: { fontSize: 12, fontWeight: '700' },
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
  emptyStateButton: { borderRadius: 14, overflow: 'hidden', ...Platform.select({ ios: { shadowColor: '#10b981', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 }, android: { elevation: 4 } }) },
  emptyStateButtonGradient: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 24, paddingVertical: 14 },
  emptyStateButtonText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  emptyHints: { flexDirection: 'row', gap: 20, marginTop: 24 },
  emptyHintItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  emptyHintText: { fontSize: 12, fontWeight: '500' },
  footerLoader: { paddingVertical: 16, alignItems: 'center' },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  modalCard: { width: '90%', maxWidth: 400, maxHeight: '85%', borderRadius: 24, padding: 20, borderWidth: 1 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  modalCloseButton: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  modalScrollView: { maxHeight: 400 },
  modalField: { marginBottom: 16 },
  modalLabel: { fontSize: 12, fontWeight: '600', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.3 },
  modalInput: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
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
});
