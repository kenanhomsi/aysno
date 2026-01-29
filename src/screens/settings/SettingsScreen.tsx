import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Modal, TextInput, TouchableOpacity, ActivityIndicator, Alert, Pressable, RefreshControl, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ScreenShell from '../../components/ScreenShell';
import FadeInUp from '../../components/FadeInUp';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../state/ThemeContext';
import { useSettings } from '../../hooks/useSettings';
import { useAuth } from '../../hooks/useAuth';
import { ProductCategory, OpportunityStage } from '../../types/database';
import { useToast } from '../../context/ToastContext';
import { useConfirmDeleteWithUndo } from '../../hooks/useConfirmDeleteWithUndo';
import { ACCENT } from '../../styles/designSystem';

// Skeleton Card
const SkeletonCard = ({ colors }: { colors: any }) => (
  <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
    <View style={[{ width: '60%', height: 14, borderRadius: 7, backgroundColor: colors.cardBorder }]} />
  </View>
);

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
  const [stageForm, setStageForm] = useState({ name: '', order_index: '', is_closed: false, is_won: false });
  const [refreshing, setRefreshing] = useState(false);

  const { t } = useTranslation();
  const { colors, isDark } = useTheme();

  // Only admins can access settings
  if (appUser?.role !== 'admin' && appUser?.role !== 'super-admin') {
    return (
      <ScreenShell>
        <View style={styles.accessDeniedContainer}>
          <View style={[styles.accessDeniedCard, { backgroundColor: colors.cardBg, borderColor: `${ACCENT.rose}20` }]}>
            <LinearGradient colors={[`${ACCENT.rose}20`, `${ACCENT.rose}10`]} style={styles.accessDeniedIcon}>
              <Ionicons name="lock-closed" size={40} color={ACCENT.rose} />
            </LinearGradient>
            <Text style={[styles.accessDeniedTitle, { color: colors.textPrimary }]}>{t('settings.accessDenied') || 'Access Denied'}</Text>
            <Text style={[styles.accessDeniedText, { color: colors.textMuted }]}>{t('settings.adminOnly') || 'This page is only accessible to administrators.'}</Text>
          </View>
        </View>
      </ScreenShell>
    );
  }

  const openAddCategory = () => { setEditingCategoryId(null); setCategoryForm({ name: '' }); setCategoryModalVisible(true); };
  const openEditCategory = (category: ProductCategory) => { setEditingCategoryId(category.id); setCategoryForm({ name: category.name }); setCategoryModalVisible(true); };

  const handleSaveCategory = async () => {
    if (!categoryForm.name.trim()) { Alert.alert(t('common.error') || 'Error', t('settings.categoryNameRequired') || 'Category name is required'); return; }
    setSaving(true);
    try {
      if (editingCategoryId) {
        const { error } = await updateCategory(editingCategoryId, { name: categoryForm.name.trim() });
        if (error) showError(error?.message || 'Failed to update category');
        else { setCategoryModalVisible(false); setCategoryForm({ name: '' }); setEditingCategoryId(null); }
      } else {
        const { error } = await createCategory({ name: categoryForm.name.trim() });
        if (error) showError(error?.message || 'Failed to create category');
        else { setCategoryModalVisible(false); setCategoryForm({ name: '' }); setEditingCategoryId(null); }
      }
    } catch (error: any) { showError(error?.message || 'An unexpected error occurred'); }
    finally { setSaving(false); }
  };

  const handleDeleteCategory = (category: ProductCategory) => {
    confirmDeleteWithUndo({
      confirmTitle: t('common.delete') || 'Delete',
      confirmMessage: t('settings.deleteCategoryConfirm') || `Are you sure you want to delete ${category.name}?`,
      cancelLabel: t('common.cancel') || 'Cancel',
      confirmLabel: t('common.delete') || 'Delete',
      successMessage: t('settings.categoryDeleted') || 'Category deleted',
      undoSuccessMessage: t('settings.categoryRestored') || 'Category restored',
      deleteAction: () => deleteCategory(category.id),
      restoreAction: () => createCategory({ name: category.name }),
    });
  };

  const openAddStage = () => { setEditingStageId(null); setStageForm({ name: '', order_index: stages.length > 0 ? (Math.max(...stages.map(s => s.order_index)) + 1).toString() : '1', is_closed: false, is_won: false }); setStageModalVisible(true); };
  const openEditStage = (stage: OpportunityStage) => { setEditingStageId(stage.id); setStageForm({ name: stage.name, order_index: stage.order_index.toString(), is_closed: stage.is_closed, is_won: stage.is_won }); setStageModalVisible(true); };

  const handleSaveStage = async () => {
    if (!stageForm.name.trim()) { Alert.alert(t('common.error') || 'Error', t('settings.stageNameRequired') || 'Stage name is required'); return; }
    setSaving(true);
    try {
      const data = { name: stageForm.name.trim(), order_index: parseInt(stageForm.order_index) || 1, is_closed: stageForm.is_closed, is_won: stageForm.is_won };
      if (editingStageId) {
        const { error } = await updateStage(editingStageId, data);
        if (error) showError(error?.message || 'Failed to update stage');
        else { setStageModalVisible(false); setStageForm({ name: '', order_index: '', is_closed: false, is_won: false }); setEditingStageId(null); }
      } else {
        const { error } = await createStage(data);
        if (error) showError(error?.message || 'Failed to create stage');
        else { setStageModalVisible(false); setStageForm({ name: '', order_index: '', is_closed: false, is_won: false }); setEditingStageId(null); }
      }
    } catch (error: any) { showError(error?.message || 'An unexpected error occurred'); }
    finally { setSaving(false); }
  };

  const handleDeleteStage = (stage: OpportunityStage) => {
    confirmDeleteWithUndo({
      confirmTitle: t('common.delete') || 'Delete',
      confirmMessage: t('settings.deleteStageConfirm') || `Are you sure you want to delete ${stage.name}?`,
      cancelLabel: t('common.cancel') || 'Cancel',
      confirmLabel: t('common.delete') || 'Delete',
      successMessage: t('settings.stageDeleted') || 'Stage deleted',
      undoSuccessMessage: t('settings.stageRestored') || 'Stage restored',
      deleteAction: () => deleteStage(stage.id),
      restoreAction: () => createStage({ name: stage.name, order_index: stage.order_index, is_closed: stage.is_closed, is_won: stage.is_won }),
    });
  };

  const handleRefresh = async () => { setRefreshing(true); try { await refetch(); } finally { setRefreshing(false); } };

  return (
    <ScreenShell>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View style={styles.headerIconWrapper}>
            <LinearGradient colors={[ACCENT.slate, ACCENT.slateDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.headerIconGradient}>
              <Ionicons name="settings" size={20} color="#ffffff" />
            </LinearGradient>
            <LinearGradient colors={[ACCENT.slate, ACCENT.slateDark]} style={styles.headerIconGlow} />
          </View>
          <View style={styles.headerTextContainer}>
            <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>{t('settings.title')}</Text>
            <View style={styles.headerSubtitleRow}>
              <View style={[styles.onlineDot, { backgroundColor: ACCENT.emerald }]} />
              <Text style={[styles.pageSubtitle, { color: colors.textMuted }]}>Manage app settings</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity style={[styles.tab, activeTab === 'categories' && styles.tabActive, { borderColor: colors.cardBorder }]} onPress={() => setActiveTab('categories')}>
          {activeTab === 'categories' ? (
            <LinearGradient colors={[`${ACCENT.teal}15`, `${ACCENT.teal}05`]} style={styles.tabGradient}>
              <Ionicons name="folder" size={16} color={ACCENT.teal} />
              <Text style={[styles.tabText, { color: ACCENT.teal }]}>{t('settings.categories')}</Text>
            </LinearGradient>
          ) : (
            <View style={styles.tabContent}>
              <Ionicons name="folder-outline" size={16} color={colors.textMuted} />
              <Text style={[styles.tabText, { color: colors.textMuted }]}>{t('settings.categories')}</Text>
            </View>
          )}
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, activeTab === 'stages' && styles.tabActive, { borderColor: colors.cardBorder }]} onPress={() => setActiveTab('stages')}>
          {activeTab === 'stages' ? (
            <LinearGradient colors={[`${ACCENT.violet}15`, `${ACCENT.violet}05`]} style={styles.tabGradient}>
              <Ionicons name="git-branch" size={16} color={ACCENT.violet} />
              <Text style={[styles.tabText, { color: ACCENT.violet }]}>{t('settings.stages')}</Text>
            </LinearGradient>
          ) : (
            <View style={styles.tabContent}>
              <Ionicons name="git-branch-outline" size={16} color={colors.textMuted} />
              <Text style={[styles.tabText, { color: colors.textMuted }]}>{t('settings.stages')}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {activeTab === 'categories' ? (
        <>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('settings.productCategories')}</Text>
            <TouchableOpacity style={styles.addButton} onPress={openAddCategory} activeOpacity={0.85}>
              <LinearGradient colors={[ACCENT.teal, ACCENT.tealDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.addButtonGradient}>
                <Ionicons name="add" size={16} color="#ffffff" />
                <Text style={styles.addButtonText}>{t('settings.addCategory')}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={[styles.listContent, (loading || categories.length === 0) && styles.emptyScrollContent]} alwaysBounceVertical overScrollMode="always" refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} colors={[colors.primary]} />}>
            {loading ? (
              <View style={styles.skeletonContainer}>
                {[...Array(3)].map((_, i) => (<FadeInUp key={i} delay={i * 80}><SkeletonCard colors={colors} /></FadeInUp>))}
              </View>
            ) : categories.length === 0 ? (
              <View style={styles.emptyContainer}>
                <LinearGradient colors={[`${ACCENT.teal}20`, `${ACCENT.teal}10`]} style={styles.emptyIcon}>
                  <Ionicons name="folder-open-outline" size={36} color={ACCENT.teal} />
                </LinearGradient>
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>{t('settings.noCategories')}</Text>
              </View>
            ) : (
              categories.map((cat, index) => (
                <FadeInUp key={cat.id} delay={30 * index}>
                  <Pressable style={({ pressed }) => [styles.card, { backgroundColor: colors.cardBg, borderColor: `${colors.textPrimary}08`, transform: [{ scale: pressed ? 0.98 : 1 }] }]}>
                    <View style={[styles.cardAccent, { backgroundColor: ACCENT.teal }]} />
                    <View style={styles.cardContent}>
                      <LinearGradient colors={[`${ACCENT.teal}20`, `${ACCENT.teal}10`]} style={styles.cardIcon}>
                        <Ionicons name="folder" size={16} color={ACCENT.teal} />
                      </LinearGradient>
                      <Text style={[styles.cardText, { color: colors.textPrimary }]}>{cat.name}</Text>
                    </View>
                    <View style={styles.cardActions}>
                      <TouchableOpacity onPress={() => openEditCategory(cat)} style={[styles.actionBtn, { backgroundColor: `${ACCENT.sky}12` }]}><Ionicons name="pencil" size={16} color={ACCENT.sky} /></TouchableOpacity>
                      <TouchableOpacity onPress={() => handleDeleteCategory(cat)} style={[styles.actionBtn, { backgroundColor: `${ACCENT.rose}12` }]}><Ionicons name="trash" size={16} color={ACCENT.rose} /></TouchableOpacity>
                    </View>
                  </Pressable>
                </FadeInUp>
              ))
            )}
          </ScrollView>
        </>
      ) : (
        <>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('settings.opportunityStages')}</Text>
            <TouchableOpacity style={styles.addButton} onPress={openAddStage} activeOpacity={0.85}>
              <LinearGradient colors={[ACCENT.violet, ACCENT.violetDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.addButtonGradient}>
                <Ionicons name="add" size={16} color="#ffffff" />
                <Text style={styles.addButtonText}>{t('settings.addStage')}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={[styles.listContent, (loading || stages.length === 0) && styles.emptyScrollContent]} alwaysBounceVertical overScrollMode="always" refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} colors={[colors.primary]} />}>
            {loading ? (
              <View style={styles.skeletonContainer}>
                {[...Array(3)].map((_, i) => (<FadeInUp key={i} delay={i * 80}><SkeletonCard colors={colors} /></FadeInUp>))}
              </View>
            ) : stages.length === 0 ? (
              <View style={styles.emptyContainer}>
                <LinearGradient colors={[`${ACCENT.violet}20`, `${ACCENT.violet}10`]} style={styles.emptyIcon}>
                  <Ionicons name="git-branch-outline" size={36} color={ACCENT.violet} />
                </LinearGradient>
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>{t('settings.noStages')}</Text>
              </View>
            ) : (
              stages.map((stage, index) => (
                <FadeInUp key={stage.id} delay={30 * index}>
                  <Pressable style={({ pressed }) => [styles.card, { backgroundColor: colors.cardBg, borderColor: `${colors.textPrimary}08`, transform: [{ scale: pressed ? 0.98 : 1 }] }]}>
                    <View style={[styles.cardAccent, { backgroundColor: ACCENT.violet }]} />
                    <View style={styles.cardContent}>
                      <LinearGradient colors={[`${ACCENT.violet}20`, `${ACCENT.violet}10`]} style={styles.cardIcon}>
                        <Ionicons name="git-branch" size={16} color={ACCENT.violet} />
                      </LinearGradient>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.cardText, { color: colors.textPrimary }]}>{stage.name}</Text>
                        <View style={styles.stageMeta}>
                          <View style={[styles.stageTag, { backgroundColor: `${colors.textPrimary}08` }]}><Text style={[styles.stageTagText, { color: colors.textMuted }]}>#{stage.order_index}</Text></View>
                          <View style={[styles.stageTag, { backgroundColor: stage.is_closed ? `${ACCENT.rose}15` : `${ACCENT.emerald}15` }]}><Text style={[styles.stageTagText, { color: stage.is_closed ? ACCENT.rose : ACCENT.emerald }]}>{stage.is_closed ? 'Closed' : 'Open'}</Text></View>
                          {stage.is_won && <View style={[styles.stageTag, { backgroundColor: `${ACCENT.amber}15` }]}><Text style={[styles.stageTagText, { color: ACCENT.amber }]}>Won</Text></View>}
                        </View>
                      </View>
                    </View>
                    <View style={styles.cardActions}>
                      <TouchableOpacity onPress={() => openEditStage(stage)} style={[styles.actionBtn, { backgroundColor: `${ACCENT.sky}12` }]}><Ionicons name="pencil" size={16} color={ACCENT.sky} /></TouchableOpacity>
                      <TouchableOpacity onPress={() => handleDeleteStage(stage)} style={[styles.actionBtn, { backgroundColor: `${ACCENT.rose}12` }]}><Ionicons name="trash" size={16} color={ACCENT.rose} /></TouchableOpacity>
                    </View>
                  </Pressable>
                </FadeInUp>
              ))
            )}
          </ScrollView>
        </>
      )}

      {/* Category Modal */}
      <Modal transparent visible={categoryModalVisible} animationType="fade" onRequestClose={() => setCategoryModalVisible(false)}>
        <Pressable style={[styles.modalBackdrop, { backgroundColor: isDark ? 'rgba(0,0,0,0.85)' : 'rgba(0,0,0,0.5)' }]} onPress={() => !saving && setCategoryModalVisible(false)}>
          <Pressable onPress={(e) => e.stopPropagation()}>
            <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>{editingCategoryId ? t('settings.editCategory') : t('settings.addCategory')}</Text>
                <TouchableOpacity style={[styles.modalCloseButton, { backgroundColor: `${colors.textPrimary}10` }]} onPress={() => setCategoryModalVisible(false)}><Ionicons name="close" size={20} color={colors.textMuted} /></TouchableOpacity>
              </View>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('settings.categoryName')}</Text>
                <TextInput style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} placeholder={t('settings.categoryNamePlaceholder')} placeholderTextColor={colors.textMuted} value={categoryForm.name} onChangeText={(text) => setCategoryForm({ name: text })} />
              </View>
              <View style={styles.modalActions}>
                <TouchableOpacity style={[styles.modalButton, styles.modalButtonSecondary, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} onPress={() => setCategoryModalVisible(false)}><Text style={[styles.modalButtonSecondaryText, { color: colors.textPrimary }]}>{t('common.cancel')}</Text></TouchableOpacity>
                <TouchableOpacity style={[styles.modalButton, saving && { opacity: 0.6 }]} onPress={handleSaveCategory} disabled={saving} activeOpacity={0.85}>
                  <LinearGradient colors={[ACCENT.teal, ACCENT.tealDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.modalButtonPrimaryGradient}>
                    {saving ? <ActivityIndicator size="small" color="#ffffff" /> : <Text style={styles.modalButtonPrimaryText}>{t('common.save')}</Text>}
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Stage Modal */}
      <Modal transparent visible={stageModalVisible} animationType="fade" onRequestClose={() => setStageModalVisible(false)}>
        <Pressable style={[styles.modalBackdrop, { backgroundColor: isDark ? 'rgba(0,0,0,0.85)' : 'rgba(0,0,0,0.5)' }]} onPress={() => !saving && setStageModalVisible(false)}>
          <Pressable onPress={(e) => e.stopPropagation()}>
            <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>{editingStageId ? t('settings.editStage') : t('settings.addStage')}</Text>
                <TouchableOpacity style={[styles.modalCloseButton, { backgroundColor: `${colors.textPrimary}10` }]} onPress={() => setStageModalVisible(false)}><Ionicons name="close" size={20} color={colors.textMuted} /></TouchableOpacity>
              </View>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('settings.stageName')}</Text>
                <TextInput style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} placeholder={t('settings.stageNamePlaceholder')} placeholderTextColor={colors.textMuted} value={stageForm.name} onChangeText={(text) => setStageForm((f) => ({ ...f, name: text }))} />
              </View>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('settings.orderIndex')}</Text>
                <TextInput style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} placeholder="1" placeholderTextColor={colors.textMuted} value={stageForm.order_index} onChangeText={(text) => setStageForm((f) => ({ ...f, order_index: text }))} keyboardType="numeric" />
              </View>
              <View style={styles.modalField}>
                <TouchableOpacity style={[styles.checkbox, { borderColor: colors.cardBorder, backgroundColor: colors.cardBg }]} onPress={() => setStageForm((f) => ({ ...f, is_closed: !f.is_closed }))}>
                  <View style={[styles.checkboxBox, { borderColor: colors.cardBorder }, stageForm.is_closed && { backgroundColor: ACCENT.violet, borderColor: ACCENT.violet }]}>{stageForm.is_closed && <Ionicons name="checkmark" size={14} color="#ffffff" />}</View>
                  <Text style={[styles.checkboxLabel, { color: colors.textPrimary }]}>{t('settings.isClosed')}</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.modalField}>
                <TouchableOpacity style={[styles.checkbox, { borderColor: colors.cardBorder, backgroundColor: colors.cardBg }]} onPress={() => setStageForm((f) => ({ ...f, is_won: !f.is_won }))}>
                  <View style={[styles.checkboxBox, { borderColor: colors.cardBorder }, stageForm.is_won && { backgroundColor: ACCENT.emerald, borderColor: ACCENT.emerald }]}>{stageForm.is_won && <Ionicons name="checkmark" size={14} color="#ffffff" />}</View>
                  <Text style={[styles.checkboxLabel, { color: colors.textPrimary }]}>{t('settings.isWon')}</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.modalActions}>
                <TouchableOpacity style={[styles.modalButton, styles.modalButtonSecondary, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} onPress={() => setStageModalVisible(false)}><Text style={[styles.modalButtonSecondaryText, { color: colors.textPrimary }]}>{t('common.cancel')}</Text></TouchableOpacity>
                <TouchableOpacity style={[styles.modalButton, saving && { opacity: 0.6 }]} onPress={handleSaveStage} disabled={saving} activeOpacity={0.85}>
                  <LinearGradient colors={[ACCENT.violet, ACCENT.violetDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.modalButtonPrimaryGradient}>
                    {saving ? <ActivityIndicator size="small" color="#ffffff" /> : <Text style={styles.modalButtonPrimaryText}>{t('common.save')}</Text>}
                  </LinearGradient>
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
  header: { marginBottom: 10, paddingHorizontal: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerIconWrapper: { position: 'relative' },
  headerIconGradient: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  headerIconGlow: { position: 'absolute', top: 4, left: 4, right: 4, bottom: -4, borderRadius: 12, opacity: 0.25, zIndex: -1 },
  headerTextContainer: { flex: 1, gap: 1 },
  headerSubtitleRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  onlineDot: { width: 5, height: 5, borderRadius: 3 },
  pageTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.4 },
  pageSubtitle: { fontSize: 12, fontWeight: '500' },
  tabs: { flexDirection: 'row', gap: 10, marginBottom: 16, paddingHorizontal: 16 },
  tab: { flex: 1, borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  tabActive: { borderColor: 'transparent' },
  tabGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12 },
  tabContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12 },
  tabText: { fontSize: 14, fontWeight: '600' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  addButton: { borderRadius: 10, overflow: 'hidden', ...Platform.select({ ios: { shadowColor: '#14b8a6', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4 }, android: { elevation: 2 } }) },
  addButtonGradient: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 8 },
  addButtonText: { color: '#ffffff', fontSize: 13, fontWeight: '600' },
  listContent: { flexGrow: 1, paddingBottom: 24, paddingHorizontal: 16, gap: 10 },
  emptyScrollContent: { flexGrow: 1, justifyContent: 'center' },
  skeletonContainer: { gap: 10 },
  card: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, paddingRight: 14, paddingVertical: 0, borderWidth: 1, overflow: 'hidden', ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.06, shadowRadius: 10 }, android: { elevation: 2 } }) },
  cardAccent: { width: 4, height: '100%' },
  cardContent: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingLeft: 12 },
  cardIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  cardText: { fontSize: 15, fontWeight: '600' },
  cardActions: { flexDirection: 'row', gap: 8 },
  actionBtn: { width: 34, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  stageMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  stageTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  stageTagText: { fontSize: 10, fontWeight: '700' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 40 },
  emptyIcon: { width: 70, height: 70, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  emptyText: { fontSize: 14 },
  accessDeniedContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  accessDeniedCard: { width: '100%', maxWidth: 320, padding: 32, borderRadius: 24, borderWidth: 1, alignItems: 'center' },
  accessDeniedIcon: { width: 80, height: 80, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  accessDeniedTitle: { fontSize: 20, fontWeight: '800', marginBottom: 8, textAlign: 'center' },
  accessDeniedText: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  modalCard: { width: '90%', maxWidth: 400, borderRadius: 24, padding: 20, borderWidth: 1 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  modalCloseButton: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  modalField: { marginBottom: 16 },
  modalLabel: { fontSize: 12, fontWeight: '600', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.3 },
  modalInput: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
  checkbox: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14 },
  checkboxBox: { width: 22, height: 22, borderWidth: 2, borderRadius: 6, marginRight: 12, justifyContent: 'center', alignItems: 'center' },
  checkboxLabel: { fontSize: 14, flex: 1 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 20, gap: 10 },
  modalButton: { borderRadius: 12, overflow: 'hidden' },
  modalButtonSecondary: { borderWidth: 1, paddingHorizontal: 20, paddingVertical: 12 },
  modalButtonSecondaryText: { fontSize: 14, fontWeight: '600' },
  modalButtonPrimaryGradient: { paddingHorizontal: 20, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  modalButtonPrimaryText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
});
