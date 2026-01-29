import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    Modal,
    Pressable,
    Animated,
    TextStyle,
    Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../state/ThemeContext';
import DatePickerField from './DatePickerField';
import { useDebounce } from '../hooks/useDebounce';
import { TableFilterState } from './TableFilter';

interface FilterModalProps {
    visible: boolean;
    onClose: () => void;
    onApply: (filters: TableFilterState) => void;
    onReset: () => void;
    initialFilters?: Partial<TableFilterState>;
}

export default function FilterModal({
    visible,
    onClose,
    onApply,
    onReset,
    initialFilters,
}: FilterModalProps) {
    const { t, i18n } = useTranslation();
    const { colors } = useTheme();
    const isRTL = i18n.language === 'ar';
    const baseTextDirection: TextStyle = { writingDirection: isRTL ? 'rtl' : 'ltr' };
    const startTextAlign: TextStyle = { ...baseTextDirection, textAlign: isRTL ? 'right' : 'left' };

    const [filters, setFilters] = useState<TableFilterState>({
        search: initialFilters?.search || '',
        fromDate: initialFilters?.fromDate || '',
        toDate: initialFilters?.toDate || '',
    });

    const slideAnim = useRef(new Animated.Value(0)).current;
    const backdropOpacity = useRef(new Animated.Value(0)).current;
    const isInitialMount = useRef(true);
    const lastAppliedSearch = useRef(filters.search);

    // Debounce search input - auto-apply after 500ms of no typing
    const debouncedSearch = useDebounce(filters.search, 500);

    useEffect(() => {
        if (visible) {
            Animated.parallel([
                Animated.spring(slideAnim, {
                    toValue: 1,
                    useNativeDriver: true,
                    tension: 65,
                    friction: 11,
                }),
                Animated.timing(backdropOpacity, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: true,
                }),
            ]).start();
            // Reset refs when modal opens
            isInitialMount.current = true;
            lastAppliedSearch.current = filters.search;
        } else {
            Animated.parallel([
                Animated.timing(slideAnim, {
                    toValue: 0,
                    duration: 250,
                    useNativeDriver: true,
                }),
                Animated.timing(backdropOpacity, {
                    toValue: 0,
                    duration: 200,
                    useNativeDriver: true,
                }),
            ]).start();
        }
    }, [visible]);

    // Auto-apply search when debounced value changes (only when modal is visible)
    useEffect(() => {
        if (!visible) return;

        // Skip on initial mount
        if (isInitialMount.current) {
            isInitialMount.current = false;
            lastAppliedSearch.current = debouncedSearch;
            return;
        }

        // Only apply if debounced search has actually changed
        if (debouncedSearch !== lastAppliedSearch.current) {
            lastAppliedSearch.current = debouncedSearch;
            setFilters((f) => ({ ...f, search: debouncedSearch }));
        }
    }, [debouncedSearch, visible]);

    const translateY = slideAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [600, 0],
    });

    const handleReset = () => {
        const cleared = {
            search: '',
            fromDate: '',
            toDate: '',
        };
        setFilters(cleared);
        onReset();
    };

    const handleApply = () => {
        onApply(filters);
        onClose();
    };

    const handleDateChange = (field: 'fromDate' | 'toDate', value: string) => {
        setFilters((f) => ({ ...f, [field]: value }));
    };

    const activeFilterCount = [
        filters.search.trim() !== '',
        filters.fromDate !== '',
        filters.toDate !== '',
    ].filter(Boolean).length;

    const hasActiveFilters = activeFilterCount > 0;

    return (
        <Modal
            transparent
            visible={visible}
            animationType="none"
            onRequestClose={onClose}
            statusBarTranslucent
        >
            <View style={styles.modalContainer}>
                {/* Backdrop with blur effect */}
                <Animated.View
                    style={[
                        styles.backdrop,
                        {
                            opacity: backdropOpacity,
                            backgroundColor: Platform.OS === 'ios' ? 'rgba(0, 0, 0, 0.4)' : 'rgba(0, 0, 0, 0.5)',
                        },
                    ]}
                >
                    <Pressable
                        style={StyleSheet.absoluteFill}
                        onPress={onClose}
                    />
                </Animated.View>

                {/* Bottom Sheet */}
                <Animated.View
                    style={[
                        styles.bottomSheet,
                        {
                            backgroundColor: colors.surface,
                            transform: [{ translateY }],
                        },
                    ]}
                >
                    {/* Handle bar */}
                    <View style={styles.handleBar}>
                        <View style={[styles.handle, { backgroundColor: colors.textMuted }]} />
                    </View>

                    {/* Header */}
                    <View style={styles.header}>
                        <TouchableOpacity onPress={handleReset} disabled={!hasActiveFilters}>
                            <Text
                                style={[
                                    styles.resetText,
                                    {
                                        color: hasActiveFilters ? colors.error : colors.textMuted,
                                        opacity: hasActiveFilters ? 1 : 0.5,
                                    },
                                ]}
                            >
                                {t('filter.reset') || 'Reset'}
                            </Text>
                        </TouchableOpacity>
                        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
                            {t('filter.title') || 'Filters'}
                        </Text>
                        <TouchableOpacity onPress={onClose}>
                            <Ionicons name="close" size={24} color={colors.textMuted} />
                        </TouchableOpacity>
                    </View>

                    {/* Content */}
                    <View style={styles.content}>
                        {/* Search Input */}
                        <View style={styles.searchWrapper}>
                            <View
                                style={[
                                    styles.searchContainer,
                                    {
                                        borderColor: filters.search.trim() !== '' ? colors.primary : colors.cardBorder,
                                        backgroundColor: colors.cardBg,
                                    },
                                ]}
                            >
                                <Ionicons
                                    name="search-outline"
                                    size={20}
                                    color={filters.search.trim() !== '' ? colors.primary : colors.textMuted}
                                    style={[styles.searchIcon, isRTL && styles.searchIconRTL]}
                                />
                                <TextInput
                                    style={[styles.searchInput, { color: colors.textPrimary }, startTextAlign]}
                                    placeholder={t('filter.search') || 'Search...'}
                                    placeholderTextColor={colors.textMuted}
                                    value={filters.search}
                                    onChangeText={(text) => setFilters((f) => ({ ...f, search: text }))}
                                />
                                {filters.search.trim() !== '' && (
                                    <TouchableOpacity
                                        onPress={() => setFilters((f) => ({ ...f, search: '' }))}
                                        style={styles.clearSearchButton}
                                    >
                                        <Ionicons name="close-circle" size={20} color={colors.textMuted} />
                                    </TouchableOpacity>
                                )}
                            </View>
                        </View>

                        {/* Date Range */}
                        <View style={styles.section}>
                            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                                {t('filter.dateRange') || 'Date Range'}
                            </Text>
                            <View style={styles.dateRow}>
                                <View style={styles.dateField}>
                                    <DatePickerField
                                        label={t('filter.fromDate') || 'From Date'}
                                        value={filters.fromDate}
                                        onChange={(value) => handleDateChange('fromDate', value)}
                                        placeholder={t('filter.selectFromDate') || 'Select from date'}
                                        colors={colors}
                                        startTextAlign={startTextAlign}
                                    />
                                </View>
                                <View style={styles.dateField}>
                                    <DatePickerField
                                        label={t('filter.toDate') || 'To Date'}
                                        value={filters.toDate}
                                        onChange={(value) => handleDateChange('toDate', value)}
                                        placeholder={t('filter.selectToDate') || 'Select to date'}
                                        colors={colors}
                                        startTextAlign={startTextAlign}
                                    />
                                </View>
                            </View>
                        </View>
                    </View>

                    {/* Footer Buttons */}
                    <View style={[styles.footer, { borderTopColor: colors.cardBorder }]}>
                        <TouchableOpacity
                            style={[
                                styles.clearAllButton,
                                {
                                    backgroundColor: hasActiveFilters ? `${colors.error}10` : colors.cardBg,
                                    borderColor: colors.cardBorder,
                                },
                            ]}
                            onPress={handleReset}
                            disabled={!hasActiveFilters}
                        >
                            <Text
                                style={[
                                    styles.clearAllButtonText,
                                    { color: hasActiveFilters ? colors.error : colors.textMuted },
                                ]}
                            >
                                {t('filter.clearAll') || 'Clear all'}
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[
                                styles.applyButton,
                                {
                                    backgroundColor: colors.primary,
                                    opacity: hasActiveFilters ? 1 : 0.6,
                                },
                            ]}
                            onPress={handleApply}
                            disabled={!hasActiveFilters}
                        >
                            <Text style={styles.applyButtonText}>
                                {t('filter.apply') || 'Apply'}
                                {hasActiveFilters && ` (${activeFilterCount})`}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </Animated.View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalContainer: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
    },
    bottomSheet: {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        maxHeight: '85%',
        paddingBottom: Platform.OS === 'ios' ? 34 : 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.25,
        shadowRadius: 12,
        elevation: 16,
    },
    handleBar: {
        alignItems: 'center',
        paddingTop: 12,
        paddingBottom: 8,
    },
    handle: {
        width: 40,
        height: 4,
        borderRadius: 2,
        opacity: 0.3,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingBottom: 20,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(0, 0, 0, 0.08)',
    },
    resetText: {
        fontSize: 16,
        fontWeight: '500',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '700',
        textAlign: 'center',
    },
    content: {
        paddingHorizontal: 20,
        paddingTop: 24,
        paddingBottom: 20,
        gap: 24,
    },
    searchWrapper: {
        width: '100%',
    },
    searchContainer: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 12,
        borderWidth: 1.5,
        paddingHorizontal: 16,
        paddingVertical: 14,
        minHeight: 52,
    },
    searchIcon: {
        marginRight: 12,
    },
    searchIconRTL: {
        marginRight: 0,
        marginLeft: 12,
    },
    searchInput: {
        flex: 1,
        fontSize: 16,
        padding: 0,
        margin: 0,
        fontWeight: '400',
    },
    clearSearchButton: {
        marginLeft: 8,
        padding: 2,
    },
    section: {
        gap: 12,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 4,
    },
    dateRow: {
        flexDirection: 'row',
        gap: 12,
    },
    dateField: {
        flex: 1,
    },
    footer: {
        flexDirection: 'row',
        gap: 12,
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 8,
        borderTopWidth: 1,
    },
    clearAllButton: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        borderWidth: 1.5,
        alignItems: 'center',
        justifyContent: 'center',
    },
    clearAllButtonText: {
        fontSize: 16,
        fontWeight: '600',
    },
    applyButton: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#2563eb',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
        elevation: 5,
    },
    applyButtonText: {
        color: '#ffffff',
        fontSize: 16,
        fontWeight: '700',
        letterSpacing: 0.3,
    },
});

