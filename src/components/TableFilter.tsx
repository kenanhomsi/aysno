import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, TextStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../state/ThemeContext';
import DatePickerField from './DatePickerField';
import { useDebounce } from '../hooks/useDebounce';

export interface TableFilterState {
    search: string;
    fromDate: string;
    toDate: string;
}

interface TableFilterProps {
    onApply: (filters: TableFilterState) => void;
    onClear: () => void;
    initialFilters?: Partial<TableFilterState>;
}

export default function TableFilter({ onApply, onClear, initialFilters }: TableFilterProps) {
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

    const isInitialMount = useRef(true);
    const lastAppliedSearch = useRef(filters.search);

    // Debounce search input - auto-apply after 2 seconds of no typing
    const debouncedSearch = useDebounce(filters.search, 500);

    // Auto-apply search when debounced value changes
    useEffect(() => {
        // Skip on initial mount
        if (isInitialMount.current) {
            isInitialMount.current = false;
            lastAppliedSearch.current = debouncedSearch;
            return;
        }

        // Only apply if debounced search has actually changed
        if (debouncedSearch !== lastAppliedSearch.current) {
            lastAppliedSearch.current = debouncedSearch;
            onApply({
                ...filters,
                search: debouncedSearch,
            });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [debouncedSearch]);

    const handleApply = () => {
        onApply(filters);
    };

    const handleClear = () => {
        const cleared = {
            search: '',
            fromDate: '',
            toDate: '',
        };
        setFilters(cleared);
        lastAppliedSearch.current = '';
        onClear();
    };

    const handleDateChange = (field: 'fromDate' | 'toDate', value: string) => {
        const updated = { ...filters, [field]: value };
        setFilters(updated);
        // Auto-apply when date changes
        onApply(updated);
    };

    const hasActiveFilters = filters.search.trim() !== '' || filters.fromDate !== '' || filters.toDate !== '';

    const activeFilterCount = [
        filters.search.trim() !== '',
        filters.fromDate !== '',
        filters.toDate !== '',
    ].filter(Boolean).length;

    return (
        <View style={[styles.container, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
            {/* Single Row Layout - All filters in one line */}
            <View style={styles.filtersRow}>
                {/* Search Input */}
                <View style={[
                    styles.searchContainer,
                    {
                        borderColor: filters.search.trim() !== '' ? colors.primary : colors.cardBorder,
                        backgroundColor: filters.search.trim() !== '' ? `${colors.primary}08` : 'transparent',
                    }
                ]}>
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
                            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                        </TouchableOpacity>
                    )}
                </View>

                {/* From Date */}
                <View style={styles.dateFieldCompact}>
                    <DatePickerField
                        label={t('filter.fromDate') || 'From Date'}
                        value={filters.fromDate}
                        onChange={(value) => handleDateChange('fromDate', value)}
                        placeholder={t('filter.selectFromDate') || 'Select from date'}
                        colors={colors}
                        startTextAlign={startTextAlign}
                        containerStyle={styles.datePickerCompact}
                        labelStyle={styles.dateLabelCompact}
                        inputStyle={styles.dateInputCompact}
                    />
                </View>

                {/* To Date */}
                <View style={styles.dateFieldCompact}>
                    <DatePickerField
                        label={t('filter.toDate') || 'To Date'}
                        value={filters.toDate}
                        onChange={(value) => handleDateChange('toDate', value)}
                        placeholder={t('filter.selectToDate') || 'Select to date'}
                        colors={colors}
                        startTextAlign={startTextAlign}
                        containerStyle={styles.datePickerCompact}
                        labelStyle={styles.dateLabelCompact}
                        inputStyle={styles.dateInputCompact}
                    />
                </View>

                {/* Action Buttons */}
                <View style={styles.buttonRowCompact}>
                    <TouchableOpacity
                        style={[
                            styles.clearButtonCompact,
                            {
                                borderColor: hasActiveFilters ? colors.error : colors.cardBorder,
                                backgroundColor: hasActiveFilters ? `${colors.error}10` : 'transparent',
                            }
                        ]}
                        onPress={handleClear}
                        disabled={!hasActiveFilters}
                        activeOpacity={0.7}
                    >
                        <Ionicons
                            name="close-circle-outline"
                            size={16}
                            color={hasActiveFilters ? colors.error : colors.textMuted}
                        />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[
                            styles.applyButtonCompact,
                            {
                                backgroundColor: colors.primary,
                                opacity: hasActiveFilters ? 1 : 0.6,
                            }
                        ]}
                        onPress={handleApply}
                        activeOpacity={0.8}
                    >
                        <Ionicons name="checkmark-circle" size={16} color="#ffffff" />
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        borderRadius: 12,
        borderWidth: 1,
        padding: 12,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    filtersRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 12,
        flexWrap: 'wrap',
    },
    searchContainer: {
        flex: 2,
        minWidth: 200,
        flexDirection: 'row',
        alignItems: 'stretch',
        borderRadius: 8,
        borderWidth: 1.5,
        paddingHorizontal: 0,
        paddingVertical: 0,
        minHeight: 44,
        overflow: 'hidden',
    },
    searchIcon: {
        marginRight: 2,
    },
    searchIconRTL: {
        marginRight: 0,
        marginLeft: 8,
    },
    searchInput: {
        flex: 1,
        fontSize: 14,
        paddingHorizontal: 10,
        paddingVertical: 0,
        outlineWidth: 0,
        borderWidth: 0,
        borderColor: 'transparent',
        margin: 0,
        minHeight: 44,
        fontWeight: '400',
    },
    clearSearchButton: {
        marginLeft: 6,
        padding: 2,
    },
    dateFieldCompact: {
        flex: 1,
        minWidth: 160,
    },
    datePickerCompact: {
        marginBottom: 0,
    },
    dateLabelCompact: {
        fontSize: 11,
        marginBottom: 4,
        fontWeight: '500',
    },
    dateInputCompact: {
        paddingVertical: 8,
        paddingHorizontal: 10,
        minHeight: 40,
    },
    buttonRowCompact: {
        flexDirection: 'row',
        gap: 8,
        alignItems: 'center',
        marginLeft: 'auto',
    },
    clearButtonCompact: {
        width: 36,
        height: 36,
        borderRadius: 8,
        borderWidth: 1.5,
        alignItems: 'center',
        justifyContent: 'center',
    },
    applyButtonCompact: {
        width: 36,
        height: 36,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#2563eb',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 3,
    },
});

