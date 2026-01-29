import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, ScrollView, Modal, TextInput, TouchableOpacity, Pressable, ActivityIndicator, RefreshControl, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ScreenShell from '../../components/ScreenShell';
import FadeInUp from '../../components/FadeInUp';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../state/ThemeContext';
import { useUsers } from '../../hooks/useUsers';
import { useAuth } from '../../hooks/useAuth';
import { AppUser } from '../../types/database';
import { useToast } from '../../context/ToastContext';
import { ACCENT } from '../../styles/designSystem';

const ROLE_OPTIONS: AppUser['role'][] = ['super-admin', 'admin', 'manager', 'sales_rep', 'data_entry'];

// Skeleton Card
const SkeletonCard = ({ colors }: { colors: any }) => (
  <View style={[styles.userCard, { backgroundColor: colors.cardBg, borderColor: `${colors.textPrimary}08` }]}>
    <View style={styles.userHeader}>
      <View style={[styles.skeletonAvatar, { backgroundColor: colors.cardBorder }]} />
      <View style={styles.userInfo}>
        <View style={[styles.skeletonLine, { backgroundColor: colors.cardBorder, width: '60%' }]} />
        <View style={[styles.skeletonLine, { backgroundColor: colors.cardBorder, width: '40%', height: 10 }]} />
      </View>
    </View>
  </View>
);

export default function UsersScreen() {
  const { users, loading, loadingMore, hasMore, totalCount, refetch, fetchMore, updateUser, changeUserPassword } = useUsers();
  const { appUser } = useAuth();
  const { showError, showSuccess } = useToast();
  const [modalVisible, setModalVisible] = useState(false);
  const [passwordModalVisible, setPasswordModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [form, setForm] = useState({ full_name: '', role: 'sales_rep' as AppUser['role'], can_approve_quotes: false });
  const [passwordForm, setPasswordForm] = useState({ newPassword: '', confirmPassword: '' });
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordUserId, setPasswordUserId] = useState<string | null>(null);
  const [rolePickerVisible, setRolePickerVisible] = useState(false);

  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const isAdmin = appUser?.role === 'admin' || appUser?.role === 'super-admin';

  const onRefresh = async () => { setRefreshing(true); await refetch(); setRefreshing(false); };

  // Access Denied
  if (!isAdmin) {
    return (
      <ScreenShell>
        <View style={styles.accessDeniedContainer}>
          <View style={[styles.accessDeniedCard, { backgroundColor: colors.cardBg, borderColor: `${ACCENT.rose}20` }]}>
            <LinearGradient colors={[`${ACCENT.rose}20`, `${ACCENT.rose}10`]} style={styles.accessDeniedIcon}>
              <Ionicons name="lock-closed" size={40} color={ACCENT.rose} />
            </LinearGradient>
            <Text style={[styles.accessDeniedTitle, { color: colors.textPrimary }]}>{t('adminUsers.accessDeniedTitle')}</Text>
            <Text style={[styles.accessDeniedText, { color: colors.textMuted }]}>{t('adminUsers.accessDeniedSubtitle')}</Text>
          </View>
        </View>
      </ScreenShell>
    );
  }

  const openEdit = (user: AppUser) => { setEditingId(user.id); setForm({ full_name: user.full_name, role: user.role, can_approve_quotes: user.can_approve_quotes || false }); setModalVisible(true); };
  const openPasswordChange = (userId: string) => { setPasswordUserId(userId); setPasswordForm({ newPassword: '', confirmPassword: '' }); setPasswordModalVisible(true); };

  const handleSave = async () => {
    if (!form.full_name.trim()) { showError(t('adminUsers.validations.nameRequired')); return; }
    if (!editingId) return;
    setSaving(true);
    try {
      const { error } = await updateUser(editingId, { full_name: form.full_name.trim(), role: form.role, can_approve_quotes: form.can_approve_quotes });
      if (error) { showError(error.message || t('adminUsers.feedback.updateFailed')); return; }
      showSuccess(t('adminUsers.feedback.updateSuccess'));
      setModalVisible(false);
    } catch (err) { showError(t('adminUsers.feedback.unexpectedError')); }
    finally { setSaving(false); }
  };

  const handlePasswordChange = async () => {
    if (!passwordUserId) return;
    if (!passwordForm.newPassword.trim()) { showError(t('adminUsers.validations.passwordRequired')); return; }
    if (passwordForm.newPassword.length < 6) { showError(t('adminUsers.validations.passwordTooShort')); return; }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) { showError(t('adminUsers.validations.passwordsDontMatch')); return; }
    setChangingPassword(true);
    try {
      const { error } = await changeUserPassword(passwordUserId, passwordForm.newPassword);
      if (error) { showError(error.message || t('adminUsers.feedback.changePasswordFailed')); return; }
      showSuccess(t('adminUsers.feedback.changePasswordSuccess'));
      setPasswordModalVisible(false);
      setPasswordForm({ newPassword: '', confirmPassword: '' });
    } catch (err) { showError(t('adminUsers.feedback.unexpectedError')); }
    finally { setChangingPassword(false); }
  };

  const getRoleGradient = (role: AppUser['role']): readonly [string, string] => {
    switch (role) {
      case 'super-admin': return ACCENT.gradientRose;
      case 'admin': return ACCENT.gradientAmber;
      case 'manager': return ACCENT.gradientSky;
      case 'sales_rep': return ACCENT.gradientEmerald;
      case 'data_entry': return ACCENT.gradientViolet;
      default: return ACCENT.gradientSlate;
    }
  };

  const getRoleLabel = (role: AppUser['role']) => {
    switch (role) {
      case 'super-admin': return t('adminDashboard.roles.super-admin');
      case 'admin': return t('adminDashboard.roles.admin');
      case 'manager': return t('adminDashboard.roles.manager');
      case 'sales_rep': return t('adminDashboard.roles.sales_rep');
      case 'data_entry': return t('adminDashboard.roles.data_entry');
      default: return role;
    }
  };

  return (
    <ScreenShell>
      {/* Header */}
      <FadeInUp style={styles.header}>
        <View style={styles.headerRow}>
          <View style={styles.headerIconWrapper}>
            <LinearGradient colors={[ACCENT.sky, ACCENT.skyDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.headerIconGradient}>
              <Ionicons name="people" size={20} color="#ffffff" />
            </LinearGradient>
            <LinearGradient colors={[ACCENT.sky, ACCENT.skyDark]} style={styles.headerIconGlow} />
          </View>
          <View style={styles.headerTextContainer}>
            <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>{t('adminUsers.title')}</Text>
            <View style={styles.headerSubtitleRow}>
              <View style={[styles.onlineDot, { backgroundColor: ACCENT.emerald }]} />
              <Text style={[styles.pageSubtitle, { color: colors.textMuted }]}>{t('adminUsers.count', { count: totalCount ?? users.length })}</Text>
            </View>
          </View>
        </View>
      </FadeInUp>

      <FlatList
        data={users}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />}
        onEndReached={() => { if (hasMore && !loadingMore && !loading) fetchMore(); }}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          loading ? (
            <View style={styles.skeletonContainer}>{[...Array(4)].map((_, i) => (<FadeInUp key={i} delay={i * 80}><SkeletonCard colors={colors} /></FadeInUp>))}</View>
          ) : (
            <View style={styles.emptyContainer}>
              <LinearGradient colors={[`${ACCENT.sky}20`, `${ACCENT.sky}10`]} style={styles.emptyIcon}><Ionicons name="people-outline" size={40} color={ACCENT.sky} /></LinearGradient>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>{t('adminUsers.empty')}</Text>
            </View>
          )
        }
        ListFooterComponent={loadingMore ? <View style={styles.footerLoader}><ActivityIndicator size="small" color={ACCENT.teal} /></View> : null}
        renderItem={({ item: user, index }) => (
          <FadeInUp delay={50 * index}>
            <Pressable style={({ pressed }) => [styles.userCard, { backgroundColor: colors.cardBg, borderColor: `${colors.textPrimary}08`, transform: [{ scale: pressed ? 0.98 : 1 }] }]} onPress={() => openEdit(user)}>
              <View style={[styles.userCardAccent, { backgroundColor: getRoleGradient(user.role)[0] }]} />
              <View style={styles.userCardContent}>
                <View style={styles.userHeader}>
                  <LinearGradient colors={getRoleGradient(user.role)} style={styles.userAvatar}><Ionicons name="person" size={20} color="#ffffff" /></LinearGradient>
                  <View style={styles.userInfo}>
                    <Text style={[styles.userName, { color: colors.textPrimary }]}>{user.full_name}</Text>
                    <View style={styles.userMeta}>
                      <View style={[styles.roleTag, { backgroundColor: `${getRoleGradient(user.role)[0]}15` }]}><Text style={[styles.roleTagText, { color: getRoleGradient(user.role)[0] }]}>{getRoleLabel(user.role)}</Text></View>
                      <Text style={[styles.userDate, { color: colors.textMuted }]}>{new Date(user.created_at).toLocaleDateString()}</Text>
                    </View>
                  </View>
                </View>
                <View style={[styles.userActions, { borderTopColor: `${colors.textPrimary}08` }]}>
                  <TouchableOpacity style={[styles.actionBtn, { backgroundColor: `${ACCENT.sky}12` }]} onPress={() => openEdit(user)}><Ionicons name="pencil" size={16} color={ACCENT.sky} /></TouchableOpacity>
                  <TouchableOpacity style={[styles.actionBtn, { backgroundColor: `${ACCENT.amber}12` }]} onPress={() => openPasswordChange(user.id)}><Ionicons name="lock-closed" size={16} color={ACCENT.amber} /></TouchableOpacity>
                </View>
              </View>
            </Pressable>
          </FadeInUp>
        )}
      />

      {/* Edit User Modal */}
      <Modal transparent visible={modalVisible} animationType="fade" onRequestClose={() => setModalVisible(false)}>
        <Pressable style={[styles.modalBackdrop, { backgroundColor: isDark ? 'rgba(0,0,0,0.85)' : 'rgba(0,0,0,0.5)' }]} onPress={() => setModalVisible(false)}>
          <Pressable onPress={(e) => e.stopPropagation()}>
            <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>{t('adminUsers.editUser')}</Text>
                <TouchableOpacity style={[styles.modalCloseButton, { backgroundColor: `${colors.textPrimary}10` }]} onPress={() => setModalVisible(false)}><Ionicons name="close" size={20} color={colors.textMuted} /></TouchableOpacity>
              </View>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('adminUsers.fullName')}</Text>
                <TextInput style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} placeholder={t('adminUsers.fullNamePlaceholder')} placeholderTextColor={colors.textMuted} value={form.full_name} onChangeText={(text) => setForm((f) => ({ ...f, full_name: text }))} />
              </View>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('adminUsers.role')}</Text>
                <TouchableOpacity style={[styles.modalInput, styles.dropdownButton, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} onPress={() => setRolePickerVisible(true)}>
                  <Text style={[styles.dropdownText, { color: colors.textPrimary }]}>{getRoleLabel(form.role)}</Text>
                  <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
              <View style={styles.modalField}>
                <View style={styles.toggleRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.modalLabel, { color: colors.textMuted, marginBottom: 4 }]}>{t('adminUsers.canApproveQuotes') || 'Can Approve Quotes'}</Text>
                    <Text style={[styles.toggleHint, { color: colors.textMuted }]}>{t('adminUsers.canApproveQuotesHint') || 'Allow user to approve/reject quotes'}</Text>
                  </View>
                  <TouchableOpacity style={[styles.toggle, { backgroundColor: form.can_approve_quotes ? ACCENT.teal : `${colors.textPrimary}20` }]} onPress={() => setForm((f) => ({ ...f, can_approve_quotes: !f.can_approve_quotes }))}>
                    <View style={[styles.toggleKnob, { transform: [{ translateX: form.can_approve_quotes ? 18 : 0 }] }]} />
                  </TouchableOpacity>
                </View>
              </View>
              <View style={styles.modalActions}>
                <TouchableOpacity style={[styles.modalButton, styles.modalButtonSecondary, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} onPress={() => setModalVisible(false)}><Text style={[styles.modalButtonSecondaryText, { color: colors.textPrimary }]}>{t('common.cancel')}</Text></TouchableOpacity>
                <TouchableOpacity style={[styles.modalButton, saving && { opacity: 0.6 }]} onPress={handleSave} disabled={saving} activeOpacity={0.85}>
                  <LinearGradient colors={[ACCENT.teal, ACCENT.tealDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.modalButtonPrimaryGradient}>
                    {saving ? <ActivityIndicator size="small" color="#ffffff" /> : <Text style={styles.modalButtonPrimaryText}>{t('common.save')}</Text>}
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Change Password Modal */}
      <Modal transparent visible={passwordModalVisible} animationType="fade" onRequestClose={() => setPasswordModalVisible(false)}>
        <Pressable style={[styles.modalBackdrop, { backgroundColor: isDark ? 'rgba(0,0,0,0.85)' : 'rgba(0,0,0,0.5)' }]} onPress={() => setPasswordModalVisible(false)}>
          <Pressable onPress={(e) => e.stopPropagation()}>
            <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>{t('adminUsers.changePassword')}</Text>
                <TouchableOpacity style={[styles.modalCloseButton, { backgroundColor: `${colors.textPrimary}10` }]} onPress={() => setPasswordModalVisible(false)}><Ionicons name="close" size={20} color={colors.textMuted} /></TouchableOpacity>
              </View>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('adminUsers.newPassword')}</Text>
                <TextInput style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} placeholder={t('adminUsers.newPasswordPlaceholder')} placeholderTextColor={colors.textMuted} value={passwordForm.newPassword} onChangeText={(text) => setPasswordForm((f) => ({ ...f, newPassword: text }))} secureTextEntry autoCapitalize="none" />
              </View>
              <View style={styles.modalField}>
                <Text style={[styles.modalLabel, { color: colors.textMuted }]}>{t('adminUsers.confirmPassword')}</Text>
                <TextInput style={[styles.modalInput, { color: colors.textPrimary, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} placeholder={t('adminUsers.confirmPasswordPlaceholder')} placeholderTextColor={colors.textMuted} value={passwordForm.confirmPassword} onChangeText={(text) => setPasswordForm((f) => ({ ...f, confirmPassword: text }))} secureTextEntry autoCapitalize="none" />
              </View>
              <View style={styles.modalActions}>
                <TouchableOpacity style={[styles.modalButton, styles.modalButtonSecondary, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]} onPress={() => setPasswordModalVisible(false)}><Text style={[styles.modalButtonSecondaryText, { color: colors.textPrimary }]}>{t('common.cancel')}</Text></TouchableOpacity>
                <TouchableOpacity style={[styles.modalButton, changingPassword && { opacity: 0.6 }]} onPress={handlePasswordChange} disabled={changingPassword} activeOpacity={0.85}>
                  <LinearGradient colors={[ACCENT.amber, ACCENT.amberDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.modalButtonPrimaryGradient}>
                    {changingPassword ? <ActivityIndicator size="small" color="#ffffff" /> : <Text style={styles.modalButtonPrimaryText}>{t('adminUsers.changePassword')}</Text>}
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Role Picker Modal */}
      <Modal transparent visible={rolePickerVisible} animationType="fade" onRequestClose={() => setRolePickerVisible(false)} presentationStyle="overFullScreen">
        <Pressable style={[styles.pickerBackdrop, { backgroundColor: isDark ? 'rgba(0,0,0,0.85)' : 'rgba(0,0,0,0.5)' }]} onPress={() => setRolePickerVisible(false)}>
          <Pressable onPress={(e) => e.stopPropagation()}>
            <View style={[styles.pickerContainer, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
              <View style={[styles.pickerHeader, { borderBottomColor: `${colors.textPrimary}08` }]}>
                <Text style={[styles.pickerTitle, { color: colors.textPrimary }]}>{t('adminUsers.rolePickerTitle')}</Text>
                <TouchableOpacity onPress={() => setRolePickerVisible(false)}><Ionicons name="close" size={22} color={colors.textMuted} /></TouchableOpacity>
              </View>
              <ScrollView style={styles.pickerList}>
                {ROLE_OPTIONS.map((role) => (
                  <Pressable key={role} style={[styles.pickerItem, form.role === role && { backgroundColor: `${ACCENT.teal}12` }]} onPress={() => { setForm((f) => ({ ...f, role })); setRolePickerVisible(false); }}>
                    <View style={styles.pickerItemRow}>
                      <LinearGradient colors={getRoleGradient(role)} style={styles.pickerItemIcon}><Ionicons name="person" size={14} color="#ffffff" /></LinearGradient>
                      <Text style={[styles.pickerItemText, { color: colors.textPrimary }]}>{getRoleLabel(role)}</Text>
                    </View>
                    {form.role === role && <Ionicons name="checkmark-circle" size={20} color={ACCENT.teal} />}
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: 16, paddingHorizontal: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerIconWrapper: { position: 'relative' },
  headerIconGradient: { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  headerIconGlow: { position: 'absolute', top: 4, left: 4, right: 4, bottom: -4, borderRadius: 13, opacity: 0.25, zIndex: -1 },
  headerTextContainer: { flex: 1, gap: 2 },
  headerSubtitleRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  onlineDot: { width: 5, height: 5, borderRadius: 3 },
  pageTitle: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
  pageSubtitle: { fontSize: 12, fontWeight: '500' },
  listContent: { paddingBottom: 24, paddingHorizontal: 16, gap: 10 },
  skeletonContainer: { gap: 10 },
  skeletonAvatar: { width: 44, height: 44, borderRadius: 22 },
  skeletonLine: { height: 14, borderRadius: 7, marginBottom: 6 },
  userCard: { flexDirection: 'row', borderRadius: 16, borderWidth: 1, overflow: 'hidden', ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.06, shadowRadius: 8 }, android: { elevation: 2 } }) },
  userCardAccent: { width: 4 },
  userCardContent: { flex: 1, padding: 14 },
  userHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  userAvatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  userInfo: { flex: 1, gap: 4 },
  userName: { fontSize: 15, fontWeight: '700' },
  userMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  roleTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  roleTagText: { fontSize: 10, fontWeight: '700' },
  userDate: { fontSize: 11 },
  userActions: { flexDirection: 'row', gap: 8, paddingTop: 12, borderTopWidth: 1 },
  actionBtn: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  emptyContainer: { alignItems: 'center', paddingVertical: 48, gap: 12 },
  emptyIcon: { width: 72, height: 72, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '600' },
  footerLoader: { paddingVertical: 20, alignItems: 'center' },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalCard: { width: '100%', maxWidth: 400, borderRadius: 24, padding: 20, borderWidth: 1 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  modalCloseButton: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  modalField: { marginBottom: 16 },
  modalLabel: { fontSize: 12, fontWeight: '600', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.3 },
  modalInput: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
  dropdownButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dropdownText: { fontSize: 15, fontWeight: '500' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  toggleHint: { fontSize: 11 },
  toggle: { width: 48, height: 28, borderRadius: 14, padding: 2, justifyContent: 'center' },
  toggleKnob: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#ffffff' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 20, gap: 10 },
  modalButton: { borderRadius: 12, overflow: 'hidden' },
  modalButtonSecondary: { borderWidth: 1, paddingHorizontal: 20, paddingVertical: 12 },
  modalButtonSecondaryText: { fontSize: 14, fontWeight: '600' },
  modalButtonPrimaryGradient: { paddingHorizontal: 20, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  modalButtonPrimaryText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  pickerBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  pickerContainer: { width: '100%', maxWidth: 400, borderRadius: 20, borderWidth: 1, maxHeight: '70%' },
  pickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 18, borderBottomWidth: 1 },
  pickerTitle: { fontSize: 18, fontWeight: '700' },
  pickerList: { maxHeight: 320 },
  pickerItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 18, marginHorizontal: 8, marginVertical: 4, borderRadius: 12 },
  pickerItemRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pickerItemIcon: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  pickerItemText: { fontSize: 15, fontWeight: '500' },
  accessDeniedContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  accessDeniedCard: { width: '100%', maxWidth: 320, padding: 32, borderRadius: 24, borderWidth: 1, alignItems: 'center' },
  accessDeniedIcon: { width: 80, height: 80, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  accessDeniedTitle: { fontSize: 20, fontWeight: '800', marginBottom: 8, textAlign: 'center' },
  accessDeniedText: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
});
