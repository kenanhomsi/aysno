import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Modal, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenShell from '../../components/ScreenShell';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../state/ThemeContext';
import { useSettings } from '../../hooks/useSettings';
import { useAuth } from '../../hooks/useAuth';
import { ProductCategory, OpportunityStage } from '../../types/database';

export default function SettingsScreen() {
  const { categories, stages, loading, createCategory, updateCategory, deleteCategory, createStage, updateStage, deleteStage } = useSettings();
  const { appUser } = useAuth();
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

  const { t } = useTranslation();
  const { colors } = useTheme();

  // Check if user has super-admin role
  if (appUser?.role !== 'super-admin') {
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
            {t('settings.superAdminOnly') || 'This page is only accessible to super administrators.'}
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
    if (!categoryForm.name.trim()) {
      Alert.alert(t('common.error') || 'Error', t('settings.categoryNameRequired') || 'Category name is required');
      return;
    }

    setSaving(true);
    try {
      if (editingCategoryId) {
        const { error } = await updateCategory(editingCategoryId, { name: categoryForm.name.trim() });
        if (error) {
          Alert.alert(t('common.error') || 'Error', error.message || 'Failed to update category');
        } else {
          setCategoryModalVisible(false);
        }
      } else {
        const { error } = await createCategory({ name: categoryForm.name.trim() });
        if (error) {
          Alert.alert(t('common.error') || 'Error', error.message || 'Failed to create category');
        } else {
          setCategoryModalVisible(false);
        }
      }
    } catch (error: any) {
      Alert.alert(t('common.error') || 'Error', error.message || 'An error occurred');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategory = (category: ProductCategory) => {
    Alert.alert(
      t('common.delete') || 'Delete',
      t('settings.deleteCategoryConfirm') || `Are you sure you want to delete ${category.name}?`,
      [
        { text: t('common.cancel') || 'Cancel', style: 'cancel' },
        {
          text: t('common.delete') || 'Delete',
          style: 'destructive',
          onPress: async () => {
            const { error } = await deleteCategory(category.id);
            if (error) {
              Alert.alert(t('common.error') || 'Error', error.message || 'Failed to delete category');
            }
          },
        },
      ]
    );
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
    if (!stageForm.name.trim()) {
      Alert.alert(t('common.error') || 'Error', t('settings.stageNameRequired') || 'Stage name is required');
      return;
    }

    setSaving(true);
    try {
      const data = {
        name: stageForm.name.trim(),
        order_index: parseInt(stageForm.order_index) || 1,
        is_closed: stageForm.is_closed,
        is_won: stageForm.is_won,
      };

      if (editingStageId) {
        const { error } = await updateStage(editingStageId, data);
        if (error) {
          Alert.alert(t('common.error') || 'Error', error.message || 'Failed to update stage');
        } else {
          setStageModalVisible(false);
        }
      } else {
        const { error } = await createStage(data);
        if (error) {
          Alert.alert(t('common.error') || 'Error', error.message || 'Failed to create stage');
        } else {
          setStageModalVisible(false);
        }
      }
    } catch (error: any) {
      Alert.alert(t('common.error') || 'Error', error.message || 'An error occurred');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteStage = (stage: OpportunityStage) => {
    Alert.alert(
      t('common.delete') || 'Delete',
      t('settings.deleteStageConfirm') || `Are you sure you want to delete ${stage.name}?`,
      [
        { text: t('common.cancel') || 'Cancel', style: 'cancel' },
        {
          text: t('common.delete') || 'Delete',
          style: 'destructive',
          onPress: async () => {
            const { error } = await deleteStage(stage.id);
            if (error) {
              Alert.alert(t('common.error') || 'Error', error.message || 'Failed to delete stage');
            }
          },
        },
      ]
    );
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
            <ScrollView contentContainerStyle={styles.listContent}>
              {categories.map((cat) => (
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
              ))}
            </ScrollView>
          )}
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
            <ScrollView contentContainerStyle={styles.listContent}>
              {stages.map((stage) => (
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
              ))}
            </ScrollView>
          )}
        </>
      )}

      {/* Category Modal */}
      <Modal
        transparent
        visible={categoryModalVisible}
        animationType="fade"
        onRequestClose={() => setCategoryModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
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
                onPress={handleSaveCategory}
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

      {/* Stage Modal */}
      <Modal
        transparent
        visible={stageModalVisible}
        animationType="fade"
        onRequestClose={() => setStageModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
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
                onPress={handleSaveStage}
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










