import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Modal, TextInput, TouchableOpacity, ActivityIndicator, Alert, Pressable, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenShell from '../../components/ScreenShell';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../state/ThemeContext';
import { useSettings } from '../../hooks/useSettings';
import { useAuth } from '../../hooks/useAuth';
import { ProductCategory, OpportunityStage } from '../../types/database';
import { useToast } from '../../context/ToastContext';
import { useConfirmDeleteWithUndo } from '../../hooks/useConfirmDeleteWithUndo';

export default function SettingsScreen() {
  const { categories, stages, loading, refetch, createCategory, updateCategory, deleteCategory, createStage, updateStage, deleteStage } = useSettings();
  const { appUser } = useAuth();
  const { showError } = useToast();
  const { confirmDeleteWithUndo } = useConfirmDeleteWithUndo();
  const [activeTab, setActiveTab] = useState<'categories' | 'stages'>('categories');
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [stageModalVisible, setStageModalVisible] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
  const [editingStageId, setEditingStageId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [categoryForm, setCategoryForm] = useState({ name: '' });
  const [stageForm, setStageForm] = useState({
    name: '',
    order_index: '',
    is_closed: false,
    is_won: false,
  });
  const [refreshing, setRefreshing] = useState(false);

  const { t } = useTranslation();
  const { colors } = useTheme();

  // Only admins can access settings
  if (appUser?.role !== 'admin') {
    return (
      <ScreenShell>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            {t('settings.title')}
          </Text>
        </View>
        <View style={styles.emptyContainer}>
          <Ionicons name="lock-closed" size={48} color={colors.textMuted} style={{ marginBottom: 16 }} />
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            {t('settings.accessDenied') || 'Access Denied'}
          </Text>
          <Text style={[styles.emptyText, { color: colors.textMuted, marginTop: 8, fontSize: 12 }]}>
            {t('settings.adminOnly') || 'This page is only accessible to administrators.'}
          </Text>
        </View>
      </ScreenShell>
    );
  }

  const openAddCategory = () => {
    setEditingCategoryId(null);
    setCategoryForm({ name: '' });
    setCategoryModalVisible(true);
  };

  const openEditCategory = (category: ProductCategory) => {
    setEditingCategoryId(category.id);
    setCategoryForm({ name: category.name });
    setCategoryModalVisible(true);
  };

  const handleSaveCategory = async () => {
    console.log('handleSaveCategory called', { categoryForm, editingCategoryId });

    if (!categoryForm.name.trim()) {
      Alert.alert(t('common.error') || 'Error', t('settings.categoryNameRequired') || 'Category name is required');
      return;
    }

    console.log('Starting save process...');
    setSaving(true);
    try {
      if (editingCategoryId) {
        const { data, error } = await updateCategory(editingCategoryId, { name: categoryForm.name.trim() });
        if (error) {
          console.error('Error updating category:', error);
          const errorMessage = error?.message || error?.toString() || 'Failed to update category';
          showError(errorMessage);
        } else {
          console.log('Category updated successfully:', data);
          setCategoryModalVisible(false);
          setCategoryForm({ name: '' });
          setEditingCategoryId(null);
        }
      } else {
        console.log('📞 Calling createCategory function...');
        const result = await createCategory({ name: categoryForm.name.trim() });
        console.log('📥 createCategory returned:', result);
        const { data, error } = result;

        if (error) {
          console.error('❌ Error creating category:', error);
          const errorMessage = error?.message || error?.toString() || 'Failed to create category';
          console.error('Error message to show:', errorMessage);
          showError(errorMessage);
        } else {
          console.log('✅ Category created successfully:', data);
          setCategoryModalVisible(false);
          setCategoryForm({ name: '' });
          setEditingCategoryId(null);
        }
      }
    } catch (error: any) {
      console.error('Unexpected error in handleSaveCategory:', error);
      showError(error?.message || 'An unexpected error occurred');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategory = (category: ProductCategory) => {
    confirmDeleteWithUndo({
      confirmTitle: t('common.delete') || 'Delete',
      confirmMessage:
        t('settings.deleteCategoryConfirm') ||
        `Are you sure you want to delete ${category.name}?`,
      cancelLabel: t('common.cancel') || 'Cancel',
      confirmLabel: t('common.delete') || 'Delete',
      successMessage: t('settings.categoryDeleted') || 'Category deleted',
      undoSuccessMessage: t('settings.categoryRestored') || 'Category restored',
      deleteAction: () => deleteCategory(category.id),
      restoreAction: () =>
        createCategory({
          name: category.name,
        }),
    });
  };

  const openAddStage = () => {
    setEditingStageId(null);
    setStageForm({ name: '', order_index: stages.length > 0 ? (Math.max(...stages.map(s => s.order_index)) + 1).toString() : '1', is_closed: false, is_won: false });
    setStageModalVisible(true);
  };

  const openEditStage = (stage: OpportunityStage) => {
    setEditingStageId(stage.id);
    setStageForm({
      name: stage.name,
      order_index: stage.order_index.toString(),
      is_closed: stage.is_closed,
      is_won: stage.is_won,
    });
    setStageModalVisible(true);
  };

  const handleSaveStage = async () => {
    console.log('handleSaveStage called', { stageForm, editingStageId });

    if (!stageForm.name.trim()) {
      Alert.alert(t('common.error') || 'Error', t('settings.stageNameRequired') || 'Stage name is required');
      return;
    }

    console.log('Starting save process...');
    setSaving(true);
    try {
      const data = {
        name: stageForm.name.trim(),
        order_index: parseInt(stageForm.order_index) || 1,
        is_closed: stageForm.is_closed,
        is_won: stageForm.is_won,
      };

      console.log('Saving stage with data:', data);

      if (editingStageId) {
        const { data: updatedData, error } = await updateStage(editingStageId, data);
        if (error) {
          console.error('Error updating stage:', error);
          const errorMessage = error?.message || error?.toString() || 'Failed to update stage';
          showError(errorMessage);
        } else {
          console.log('Stage updated successfully:', updatedData);
          setStageModalVisible(false);
          setStageForm({ name: '', order_index: '', is_closed: false, is_won: false });
          setEditingStageId(null);
        }
      } else {
        console.log('📞 Calling createStage function...');
        const result = await createStage(data);
        console.log('📥 createStage returned:', result);
        const { data: createdData, error } = result;

        if (error) {
          console.error('❌ Error creating stage:', error);
          const errorMessage = error?.message || error?.toString() || 'Failed to create stage';
          console.error('Error message to show:', errorMessage);
          showError(errorMessage);
        } else {
          console.log('✅ Stage created successfully:', createdData);
          setStageModalVisible(false);
          setStageForm({ name: '', order_index: '', is_closed: false, is_won: false });
          setEditingStageId(null);
        }
      }
    } catch (error: any) {
      console.error('Unexpected error in handleSaveStage:', error);
      showError(error?.message || 'An unexpected error occurred');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteStage = (stage: OpportunityStage) => {
    confirmDeleteWithUndo({
      confirmTitle: t('common.delete') || 'Delete',
      confirmMessage:
        t('settings.deleteStageConfirm') ||
        `Are you sure you want to delete ${stage.name}?`,
      cancelLabel: t('common.cancel') || 'Cancel',
      confirmLabel: t('common.delete') || 'Delete',
      successMessage: t('settings.stageDeleted') || 'Stage deleted',
      undoSuccessMessage: t('settings.stageRestored') || 'Stage restored',
      deleteAction: () => deleteStage(stage.id),
      restoreAction: () =>
        createStage({
          name: stage.name,
          order_index: stage.order_index,
          is_closed: stage.is_closed,
          is_won: stage.is_won,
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
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          {t('settings.title')}
        </Text>
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'categories' && styles.tabActive,
            { borderColor: colors.cardBorder }
          ]}
          onPress={() => setActiveTab('categories')}
        >
          <Text style={[
            styles.tabText,
            { color: activeTab === 'categories' ? colors.primary : colors.textMuted }
          ]}>
            {t('settings.categories')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'stages' && styles.tabActive,
            { borderColor: colors.cardBorder }
          ]}
          onPress={() => setActiveTab('stages')}
        >
          <Text style={[
            styles.tabText,
            { color: activeTab === 'stages' ? colors.primary : colors.textMuted }
          ]}>
            {t('settings.stages')}
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'categories' ? (
        <>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              {t('settings.productCategories')}
            </Text>
            <TouchableOpacity style={styles.addButton} onPress={openAddCategory}>
              <Text style={styles.addButtonText}>
                {t('settings.addCategory')}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={[
              styles.listContent,
              (loading || categories.length === 0) && styles.emptyScrollContent,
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
            ) : categories.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                  {t('settings.noCategories')}
                </Text>
              </View>
            ) : (
              categories.map((cat) => (
                <View
                  key={cat.id}
                  style={[
                    styles.card,
                    { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                  ]}
                >
                  <Text style={[styles.cardText, { color: colors.textPrimary }]}>
                    {cat.name}
                  </Text>
                  <View style={styles.cardActions}>
                    <TouchableOpacity onPress={() => openEditCategory(cat)}>
                      <Ionicons name="pencil-outline" size={20} color={colors.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDeleteCategory(cat)}>
                      <Ionicons name="trash-outline" size={20} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </ScrollView>
        </>
      ) : (
        <>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              {t('settings.opportunityStages')}
            </Text>
            <TouchableOpacity style={styles.addButton} onPress={openAddStage}>
              <Text style={styles.addButtonText}>
                {t('settings.addStage')}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={[
              styles.listContent,
              (loading || stages.length === 0) && styles.emptyScrollContent,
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
            ) : stages.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                  {t('settings.noStages')}
                </Text>
              </View>
            ) : (
              stages.map((stage) => (
                <View
                  key={stage.id}
                  style={[
                    styles.card,
                    { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.cardText, { color: colors.textPrimary }]}>
                      {stage.name}
                    </Text>
                    <Text style={[styles.cardMeta, { color: colors.textMuted }]}>
                      {t('settings.order')}: {stage.order_index} | {stage.is_closed ? t('settings.closed') : t('settings.open')} | {stage.is_won ? t('settings.won') : t('settings.notWon')}
                    </Text>
                  </View>
                  <View style={styles.cardActions}>
                    <TouchableOpacity onPress={() => openEditStage(stage)}>
                      <Ionicons name="pencil-outline" size={20} color={colors.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDeleteStage(stage)}>
                      <Ionicons name="trash-outline" size={20} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </ScrollView>
        </>
      )}

      {/* Category Modal */}
      <Modal
        transparent
        visible={categoryModalVisible}
        animationType="fade"
        onRequestClose={() => setCategoryModalVisible(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => !saving && setCategoryModalVisible(false)}
        >
          <Pressable onPress={(e) => e.stopPropagation()}>
            <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                {editingCategoryId
                  ? t('settings.editCategory')
                  : t('settings.addCategory')}
              </Text>

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('settings.categoryName')}
                </Text>
                <TextInput
                  style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                  placeholder={t('settings.categoryNamePlaceholder')}
                  placeholderTextColor="#6b7280"
                  value={categoryForm.name}
                  onChangeText={(text) => setCategoryForm({ name: text })}
                />
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalButtonSecondary]}
                  onPress={() => setCategoryModalVisible(false)}
                >
                  <Text style={styles.modalButtonSecondaryText}>
                    {t('common.cancel')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalButtonPrimary, saving && { opacity: 0.6 }]}
                  onPress={() => {
                    console.log('Category save button pressed');
                    handleSaveCategory();
                  }}
                  disabled={saving}
                  activeOpacity={0.7}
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
          </Pressable>
        </Pressable>
      </Modal>

      {/* Stage Modal */}
      <Modal
        transparent
        visible={stageModalVisible}
        animationType="fade"
        onRequestClose={() => setStageModalVisible(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => !saving && setStageModalVisible(false)}
        >
          <Pressable onPress={(e) => e.stopPropagation()}>
            <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                {editingStageId
                  ? t('settings.editStage')
                  : t('settings.addStage')}
              </Text>

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('settings.stageName')}
                </Text>
                <TextInput
                  style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                  placeholder={t('settings.stageNamePlaceholder')}
                  placeholderTextColor="#6b7280"
                  value={stageForm.name}
                  onChangeText={(text) => setStageForm((f) => ({ ...f, name: text }))}
                />
              </View>

              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>
                  {t('settings.orderIndex')}
                </Text>
                <TextInput
                  style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
                  placeholder="1"
                  placeholderTextColor="#6b7280"
                  value={stageForm.order_index}
                  onChangeText={(text) => setStageForm((f) => ({ ...f, order_index: text }))}
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.modalField}>
                <TouchableOpacity
                  style={[styles.checkbox, { borderColor: colors.cardBorder }]}
                  onPress={() => setStageForm((f) => ({ ...f, is_closed: !f.is_closed }))}
                >
                  <Ionicons
                    name={stageForm.is_closed ? 'checkbox' : 'square-outline'}
                    size={24}
                    color={stageForm.is_closed ? colors.primary : colors.textMuted}
                  />
                  <Text style={[styles.checkboxLabel, { color: colors.textPrimary }]}>
                    {t('settings.isClosed')}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.modalField}>
                <TouchableOpacity
                  style={[styles.checkbox, { borderColor: colors.cardBorder }]}
                  onPress={() => setStageForm((f) => ({ ...f, is_won: !f.is_won }))}
                >
                  <Ionicons
                    name={stageForm.is_won ? 'checkbox' : 'square-outline'}
                    size={24}
                    color={stageForm.is_won ? colors.primary : colors.textMuted}
                  />
                  <Text style={[styles.checkboxLabel, { color: colors.textPrimary }]}>
                    {t('settings.isWon')}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalButtonSecondary]}
                  onPress={() => setStageModalVisible(false)}
                >
                  <Text style={styles.modalButtonSecondaryText}>
                    {t('common.cancel')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalButtonPrimary, saving && { opacity: 0.6 }]}
                  onPress={() => {
                    console.log('Stage save button pressed');
                    handleSaveStage();
                  }}
                  disabled={saving}
                  activeOpacity={0.7}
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
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
  },
  tabs: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: 'rgba(79, 70, 229, 0.1)',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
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
    justifyContent: 'space-between',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
  },
  cardText: {
    fontSize: 14,
    fontWeight: '600',
  },
  cardMeta: {
    fontSize: 12,
    marginTop: 4,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 12,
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
  checkbox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  checkboxLabel: {
    fontSize: 14,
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
});










