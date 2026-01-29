import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  TextStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../state/ThemeContext';
import { useUsers } from '../hooks/useUsers';
import { AppUser } from '../types/database';

interface UserMultiSelectModalProps {
  visible: boolean;
  onClose: () => void;
  selectedUserIds: string[];
  onConfirm: (userIds: string[]) => void;
  title?: string;
}

export default function UserMultiSelectModal({
  visible,
  onClose,
  selectedUserIds,
  onConfirm,
  title,
}: UserMultiSelectModalProps) {
  const { users, loading } = useUsers();
  const { colors, isDark } = useTheme();
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === 'ar';
  const baseTextDirection: TextStyle = { writingDirection: isRTL ? 'rtl' : 'ltr' };
  const startTextAlign: TextStyle = { ...baseTextDirection, textAlign: isRTL ? 'right' : 'left' };

  const [tempSelected, setTempSelected] = useState<string[]>(selectedUserIds);

  useEffect(() => {
    if (visible) {
      setTempSelected(selectedUserIds);
    }
  }, [visible, selectedUserIds]);

  const toggleUser = (userId: string) => {
    setTempSelected((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const handleConfirm = () => {
    onConfirm(tempSelected);
    onClose();
  };

  const getRoleColor = (role: AppUser['role']) => {
    switch (role) {
      case 'super-admin':
        return '#ef4444';
      case 'admin':
        return '#f59e0b';
      case 'manager':
        return '#3b82f6';
      case 'sales_rep':
        return '#10b981';
      case 'data_entry':
        return '#8b5cf6';
      default:
        return colors.textMuted;
    }
  };

  return (
    <Modal
      transparent
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={[styles.backdrop, { backgroundColor: isDark ? 'rgba(15,23,42,0.85)' : 'rgba(0,0,0,0.5)' }]}>
        <View style={[styles.container, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
          <View style={[styles.header, { borderBottomColor: colors.cardBorder }]}>
            <Text style={[styles.title, { color: colors.textPrimary }, startTextAlign]}>
              {title || t('common.selectUsers') || 'Select Users'}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : (
            <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
              {users.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                    {t('common.noUsers') || 'No users available'}
                  </Text>
                </View>
              ) : (
                users.map((user) => {
                  const isSelected = tempSelected.includes(user.id);
                  return (
                    <TouchableOpacity
                      key={user.id}
                      style={[
                        styles.userItem,
                        { borderBottomColor: colors.cardBorder },
                        isSelected && { backgroundColor: isDark ? 'rgba(79, 70, 229, 0.1)' : 'rgba(37, 99, 235, 0.1)' },
                      ]}
                      onPress={() => toggleUser(user.id)}
                    >
                      <View style={styles.userInfo}>
                        <View style={[styles.avatar, { backgroundColor: `${getRoleColor(user.role)}20` }]}>
                          <Ionicons name="person" size={20} color={getRoleColor(user.role)} />
                        </View>
                        <View style={styles.userDetails}>
                          <Text style={[styles.userName, { color: colors.textPrimary }, startTextAlign]}>
                            {user.full_name}
                          </Text>
                          <View style={[styles.roleBadge, { backgroundColor: `${getRoleColor(user.role)}20` }]}>
                            <Text style={[styles.roleText, { color: getRoleColor(user.role) }]}>
                              {t(`adminDashboard.roles.${user.role}` as any) || user.role}
                            </Text>
                          </View>
                        </View>
                      </View>
                      {isSelected && (
                        <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
                      )}
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
          )}

          <View style={[styles.footer, { borderTopColor: colors.cardBorder }]}>
            <Text style={[styles.selectedCount, { color: colors.textMuted }, startTextAlign]}>
              {tempSelected.length} {t('common.selected') || 'selected'}
            </Text>
            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton, { borderColor: colors.cardBorder }]}
                onPress={onClose}
              >
                <Text style={[styles.cancelButtonText, { color: colors.textPrimary }]}>
                  {t('common.cancel')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.confirmButton, { backgroundColor: colors.primary }]}
                onPress={handleConfirm}
              >
                <Text style={styles.confirmButtonText}>
                  {t('common.confirm') || 'Confirm'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  container: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    maxHeight: 400,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
  },
  userItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userDetails: {
    flex: 1,
    gap: 4,
  },
  userName: {
    fontSize: 15,
    fontWeight: '600',
  },
  roleBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  roleText: {
    fontSize: 11,
    fontWeight: '600',
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    gap: 12,
  },
  selectedCount: {
    fontSize: 12,
    fontWeight: '500',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  confirmButton: {},
  confirmButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },
});
