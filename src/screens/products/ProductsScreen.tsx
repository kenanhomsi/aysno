import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, FlatList, ScrollView, Modal, TextInput, TouchableOpacity, Pressable, ActivityIndicator, Alert, RefreshControl, Platform } from 'react-native';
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
import { PickerModal } from '../../components/PickerModal';
import { styles } from './styles';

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

type ProductRowProps = {
  product: Product;
  index: number;
  colors: { cardBg: string; textPrimary: string; textMuted: string; textSecondary: string };
  isSmallScreen: boolean;
  isAdmin: boolean;
  getCategoryName: (categoryId: number | null) => string;
  formatPrice: (price: number | null, currency: string | null) => string;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
};

const ProductRow = React.memo(function ProductRow({
  product: p,
  index,
  colors,
  isSmallScreen,
  isAdmin,
  getCategoryName,
  formatPrice,
  onEdit,
  onDelete,
}: ProductRowProps) {
  return (
    <FadeInUp delay={30 * Math.min(index, 8)}>
      <Pressable
        style={({ pressed }) => [
          styles.card,
          isSmallScreen && styles.mobileCard,
          { backgroundColor: colors.cardBg, borderColor: `${colors.textPrimary}08`, transform: [{ scale: pressed ? 0.985 : 1 }] },
        ]}
        onPress={() => onEdit(p)}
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
                  <TouchableOpacity style={[styles.mobileBtn, { backgroundColor: `${ACCENT.rose}12` }]} onPress={(e) => { e.stopPropagation?.(); onDelete(p); }} activeOpacity={0.7}>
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
                <TouchableOpacity onPress={() => onDelete(p)} style={[styles.iconButton, { backgroundColor: `${ACCENT.rose}10` }]}>
                  <Ionicons name="trash-outline" size={16} color={ACCENT.rose} />
                </TouchableOpacity>
              )}
            </View>
          </>
        )}
      </Pressable>
    </FadeInUp>
  );
});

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

  const products = productsData?.pages.flatMap(page => page.data) ?? [];
  const totalCount = productsData?.pages[0]?.count ?? null;

  const { data: categoriesData = [] } = useProductCategoriesQuery();
  const categories = categoriesData || [];
  const categoryById = useMemo(() => Object.fromEntries((categories as ProductCategory[]).map((c) => [c.id, c])), [categories]);

  const createProductMutation = useCreateProduct();
  const updateProductMutation = useUpdateProduct();
  const deleteProductMutation = useDeleteProduct();

  const isCreating = createProductMutation.isPending;
  const isUpdating = updateProductMutation.isPending;
  const isDeleting = deleteProductMutation.isPending;
  const { appUser } = useAuth();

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

  const getCategoryName = useCallback((categoryId: number | null) => (categoryId != null ? (categoryById[categoryId]?.name ?? '') : ''), [categoryById]);
  const getSelectedCategoryName = () => (form.category_id ? getCategoryName(parseInt(form.category_id, 10)) : '');

  const openAdd = useCallback(() => {
    setEditingId(null);
    setForm({ name: '', sku: '', category_id: '', base_price: '', currency: 'SAR' });
    setModalVisible(true);
  }, []);

  const openEdit = useCallback((product: Product) => {
    setEditingId(product.id);
    setForm({
      name: product.name,
      sku: product.sku || '',
      category_id: product.category_id?.toString() || '',
      base_price: product.base_price?.toString() || '',
      currency: product.currency || 'SAR',
    });
    setModalVisible(true);
  }, []);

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

  const handleDelete = useCallback((product: Product) => {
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
  }, [isAdmin, confirmDeleteWithUndo, t, deleteProductMutation, createProductMutation]);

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

  const formatPrice = useCallback((price: number | null, currency: string | null) => {
    if (!price) return '-';
    return `${currency || 'SAR'} ${Number(price).toLocaleString()}`;
  }, []);

  const renderItem = useCallback(
    ({ item, index }: { item: Product; index: number }) => (
      <ProductRow
        product={item}
        index={index}
        colors={colors}
        isSmallScreen={isSmallScreen}
        isAdmin={isAdmin}
        getCategoryName={getCategoryName}
        formatPrice={formatPrice}
        onEdit={openEdit}
        onDelete={handleDelete}
      />
    ),
    [colors, isSmallScreen, isAdmin, getCategoryName, formatPrice, openEdit, handleDelete]
  );

  const categoryPickerOptions = useMemo(
    () => (categories as ProductCategory[]).map((c) => ({ value: c.id.toString(), label: c.name })),
    [categories]
  );
  const categoryPickerFirstOption = useMemo(() => ({ value: '', label: t('common.none') || 'None (Optional)' }), [t]);
  const currencyPickerOptions = useMemo(() => currencyOptions.map((c) => ({ value: c, label: c })), []);
  const pickerColors = useMemo(
    () => ({
      textPrimary: colors.textPrimary,
      textMuted: colors.textMuted,
      cardBg: colors.cardBg,
      cardBorder: colors.cardBorder,
      primary: colors.primary,
      surface: colors.surface,
    }),
    [colors]
  );

  return (
    <ScreenShell>
      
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

      {shouldUseMobileFilter ? (
        <FilterModal visible={filterModalVisible} onClose={() => setFilterModalVisible(false)} onApply={handleApplyFilter} onReset={handleClearFilter} initialFilters={filters} />
      ) : (
        <TableFilter onApply={handleApplyFilter} onClear={handleClearFilter} initialFilters={filters} />
      )}

      {!isSmallScreen && (
        <View style={[styles.tableHeader, { backgroundColor: `${colors.textPrimary}05` }]}>
          <Text style={[styles.colHeader, { flex: 2, color: colors.textMuted }]}>{t('products.table.name')}</Text>
          <Text style={[styles.colHeader, { flex: 1, color: colors.textMuted }]}>{t('products.table.category')}</Text>
          <Text style={[styles.colHeader, { flex: 1, color: colors.textMuted }]}>{t('products.table.createdAt') || 'Created'}</Text>
          <Text style={[styles.colHeader, { flex: 1, color: colors.textMuted }]}>{t('products.table.updatedAt') || 'Updated'}</Text>
          <Text style={[styles.colHeader, { flex: 1, color: colors.textMuted, textAlign: 'right' }]}>{t('products.table.price')}</Text>
        </View>
      )}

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
        renderItem={renderItem}
      />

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

      <PickerModal<string>
        visible={currencyPickerVisible}
        onClose={() => setCurrencyPickerVisible(false)}
        title={t('products.modal.currency') || 'Select Currency'}
        options={currencyPickerOptions}
        selectedValue={form.currency || null}
        onSelect={(value) => setForm((f) => ({ ...f, currency: value }))}
        colors={pickerColors}
      />
      <PickerModal<string>
        visible={categoryPickerVisible}
        onClose={() => setCategoryPickerVisible(false)}
        title={t('products.modal.category') || 'Select Category'}
        options={categoryPickerOptions}
        selectedValue={form.category_id || null}
        onSelect={(value) => setForm((f) => ({ ...f, category_id: value }))}
        emptyMessage={t('products.noCategories') || 'No categories'}
        firstOption={categoryPickerFirstOption}
        colors={pickerColors}
      />
    </ScreenShell>
  );
}
