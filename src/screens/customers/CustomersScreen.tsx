import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, FlatList, Modal, TextInput, TouchableOpacity, Pressable, Platform, ActivityIndicator, TextStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import ScreenShell from '../../components/ScreenShell';
import FadeInUp from '../../components/FadeInUp';
import { useTheme } from '../../state/ThemeContext';
import { useContactsQuery } from '../../queries/contacts/queries';
import { useCompaniesQuery } from '../../queries/companies/queries';
import { Contact, Company } from '../../types/database';
import { styles } from './styles';

const getInitials = (name: string) => name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);

type CustomerRowProps = {
  contact: Contact;
  index: number;
  colors: { cardBg: string; cardBorder: string; textPrimary: string; textMuted: string; primary: string; shadow?: string };
  isRTL: boolean;
  getCompanyName: (companyId: string) => string;
  startTextAlign: TextStyle;
  endTextAlign: TextStyle;
  t: (key: string) => string;
};

const CustomerRow = React.memo(function CustomerRow({
  contact: c,
  index,
  colors,
  isRTL,
  getCompanyName,
  startTextAlign,
  endTextAlign,
  t,
}: CustomerRowProps) {
  return (
    <FadeInUp delay={60 * index}>
      <Pressable
        style={({ pressed }) => [
          styles.card,
          isRTL && styles.rowReverse,
          {
            backgroundColor: colors.cardBg,
            borderColor: colors.cardBorder,
            opacity: pressed ? 0.7 : 1,
            transform: [{ scale: pressed ? 0.98 : 1 }],
            ...Platform.select({
              ios: { shadowColor: colors.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
              android: { elevation: 2 },
            }),
          },
        ]}
      >
        <View style={[styles.cardLeft, isRTL && styles.rowReverse]}>
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text style={styles.avatarText}>{getInitials(`${c.first_name} ${c.last_name || ''}`.trim())}</Text>
          </View>
          <View style={styles.cardInfo}>
            <Text style={[styles.customerName, { color: colors.textPrimary }, startTextAlign]}>
              {`${c.first_name} ${c.last_name || ''}`.trim()}
            </Text>
            <Text style={[styles.customerSubtitle, { color: colors.textMuted }, startTextAlign]}>
              {getCompanyName(c.company_id) || t('customers.card.companyPlaceholder')}
            </Text>
          </View>
        </View>
        <View style={[styles.cardRight, isRTL && styles.rowReverse]}>
          <View style={[styles.statusPill, { backgroundColor: `${colors.primary}20` }]}>
            <Text style={[styles.statusText, { color: colors.primary }, endTextAlign]}>
              {t('customers.card.statusContact') || 'Contact'}
            </Text>
          </View>
          <TouchableOpacity style={styles.menuButton}>
            <Ionicons name="ellipsis-vertical" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
      </Pressable>
    </FadeInUp>
  );
});

export default function CustomersScreen() {
  const {
    data: contactsData,
    isLoading: loading,
    isFetchingNextPage: loadingMore,
    hasNextPage: hasMore,
    fetchNextPage,
    refetch
  } = useContactsQuery();

  const contacts = contactsData?.pages.flatMap(page => page.data) ?? [];
  const totalCount = contactsData?.pages[0]?.count ?? null;

  const { data: companiesData } = useCompaniesQuery();
  const companies = companiesData?.pages.flatMap(page => page.data) ?? [];
  const companyById = useMemo(() => Object.fromEntries(companies.map((c: Company) => [c.id, c])), [companies]);
  const [modalVisible, setModalVisible] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    status: '',
  });

  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const isRTL = i18n.language === 'ar';
  const baseTextDirection: TextStyle = { writingDirection: isRTL ? 'rtl' : 'ltr' };
  const startTextAlign: TextStyle = { ...baseTextDirection, textAlign: isRTL ? 'right' : 'left' };
  const endTextAlign: TextStyle = { ...baseTextDirection, textAlign: isRTL ? 'left' : 'right' };

  const getCompanyName = useCallback((companyId: string) => companyById[companyId]?.name ?? '', [companyById]);
  const handleAddCustomer = useCallback(() => setModalVisible(true), []);
  const handleSave = useCallback(() => { setModalVisible(false); }, []);

  const renderItem = useCallback(
    ({ item, index }: { item: Contact; index: number }) => (
      <CustomerRow
        contact={item}
        index={index}
        colors={colors}
        isRTL={isRTL}
        getCompanyName={getCompanyName}
        startTextAlign={startTextAlign}
        endTextAlign={endTextAlign}
        t={t}
      />
    ),
    [colors, isRTL, getCompanyName, startTextAlign, endTextAlign, t]
  );

  return (
    <ScreenShell>
      <View style={[styles.header, isRTL && styles.rowReverse]}>
        <View>
          <Text style={[styles.title, { color: colors.textPrimary }, startTextAlign]}>
            {t('customers.title')}
          </Text>
          <Text style={[styles.count, { color: colors.textMuted }, startTextAlign]}>
            {t('customers.countLabel', { count: totalCount ?? contacts.length })}
          </Text>
        </View>
        <View style={[styles.headerActions, isRTL && styles.rowReverse]}>
          <TouchableOpacity
            style={[
              styles.searchButton,
              {
                backgroundColor: colors.cardBg,
                borderColor: colors.cardBorder,
              },
            ]}
            activeOpacity={0.7}
          >
            <Ionicons name="search" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.addButton,
              {
                backgroundColor: colors.primary,
                ...Platform.select({
                  ios: {
                    shadowColor: colors.primary,
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.3,
                    shadowRadius: 4,
                  },
                  android: {
                    elevation: 3,
                  },
                }),
              },
            ]}
            onPress={handleAddCustomer}
            activeOpacity={0.8}
          >
            <Ionicons name="add" size={20} color="#ffffff" />
            <Text style={styles.addButtonText}>
              {t('customers.add')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.tabsRow}>
        <View
          style={[
            styles.tabActive,
            { backgroundColor: colors.primary },
          ]}
        >
          <Text style={[styles.tabActiveText, { color: '#ffffff' }]}>
            {t('customers.tabs.all')}
          </Text>
        </View>
        <View
          style={[
            styles.tabInactive,
            { backgroundColor: colors.chipBg, borderColor: colors.cardBorder },
          ]}
        >
          <Text style={[styles.tabInactiveText, { color: colors.textMuted }]}>
            {t('customers.tabs.active')}
          </Text>
        </View>
        <View
          style={[
            styles.tabInactive,
            { backgroundColor: colors.chipBg, borderColor: colors.cardBorder },
          ]}
        >
          <Text style={[styles.tabInactiveText, { color: colors.textMuted }]}>
            {t('customers.tabs.coldCalls')}
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : contacts.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            {t('customers.noCustomers') || 'No customers yet'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={contacts}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onEndReached={() => {
            if (hasMore && !loadingMore && !loading) {
              fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            loadingMore ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={colors.primary} />
              </View>
            ) : null
          }
          renderItem={renderItem}
        />
      )}

      <Modal
        transparent
        visible={modalVisible}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={styles.absoluteFill}
            onPress={() => setModalVisible(false)}
          />
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.cardBorder,
                ...Platform.select({
                  ios: {
                    shadowColor: colors.shadowDark,
                    shadowOffset: { width: 0, height: 8 },
                    shadowOpacity: 0.3,
                    shadowRadius: 16,
                  },
                  android: {
                    elevation: 8,
                  },
                }),
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                {editingId
                  ? t('customers.modal.editTitle')
                  : t('customers.modal.addTitle')}
              </Text>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>
                {t('customers.modal.name')}
              </Text>
              <TextInput
                style={[
                  styles.modalInput,
                  {
                    color: colors.textPrimary,
                    backgroundColor: colors.cardBg,
                    borderColor: colors.cardBorder,
                  },
                ]}
                placeholder={t('customers.modal.namePlaceholder')}
                placeholderTextColor={colors.textMuted}
                value={form.name}
                onChangeText={(text) => setForm((f) => ({ ...f, name: text }))}
              />
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>
                {t('customers.modal.status')}
              </Text>
              <TextInput
                style={[
                  styles.modalInput,
                  {
                    color: colors.textPrimary,
                    backgroundColor: colors.cardBg,
                    borderColor: colors.cardBorder,
                  },
                ]}
                placeholder={t('customers.modal.statusPlaceholder')}
                placeholderTextColor={colors.textMuted}
                value={form.status}
                onChangeText={(text) => setForm((f) => ({ ...f, status: text }))}
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  styles.modalButtonSecondary,
                  {
                    backgroundColor: colors.cardBg,
                    borderColor: colors.cardBorder,
                  },
                ]}
                onPress={() => setModalVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={[styles.modalButtonSecondaryText, { color: colors.textPrimary }]}>
                  {t('common.cancel')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  styles.modalButtonPrimary,
                  {
                    backgroundColor: colors.primary,
                    ...Platform.select({
                      ios: {
                        shadowColor: colors.primary,
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.3,
                        shadowRadius: 4,
                      },
                      android: {
                        elevation: 3,
                      },
                    }),
                  },
                ]}
                onPress={handleSave}
                activeOpacity={0.8}
              >
                <Text style={styles.modalButtonPrimaryText}>
                  {t('common.save')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenShell>
  );
}

