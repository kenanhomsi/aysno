import React from 'react';
import { View, Text, StyleSheet, Modal, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { pickerStyles } from '../styles/picker.styles';

const styles = StyleSheet.create(pickerStyles);

export type PickerOption<T> = { value: T; label: string; disabled?: boolean };

export type PickerModalColors = {
  textPrimary: string;
  textMuted: string;
  cardBg: string;
  cardBorder: string;
  primary: string;
  surface?: string;
};

type PickerModalProps<T extends string> = {
  visible: boolean;
  onClose: () => void;
  title: string;
  options: PickerOption<T>[];
  selectedValue: T | null;
  onSelect: (value: T) => void;
  emptyMessage?: string;
  firstOption?: PickerOption<T>;
  colors: PickerModalColors;
};

export function PickerModal<T extends string>({
  visible,
  onClose,
  title,
  options,
  selectedValue,
  onSelect,
  emptyMessage,
  firstOption,
  colors,
}: PickerModalProps<T>) {
  const handleSelect = (value: T) => {
    onSelect(value);
    onClose();
  };
  const surfaceBg = colors.surface ?? colors.cardBg;
  return (
    <Modal
      transparent
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      presentationStyle="overFullScreen"
    >
      <View style={styles.pickerBackdrop}>
        <View style={[styles.pickerContainer, { backgroundColor: surfaceBg, borderColor: colors.cardBorder }]}>
          <View style={styles.pickerHeader}>
            <Text style={[styles.pickerTitle, { color: colors.textPrimary }]}>{title}</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.pickerList}>
            {firstOption && (
              <TouchableOpacity
                style={[
                  styles.pickerItem,
                  selectedValue === firstOption.value && styles.pickerItemSelected,
                  { borderBottomColor: colors.cardBorder },
                ]}
                onPress={() => handleSelect(firstOption.value)}
              >
                <Text style={[styles.pickerItemText, { color: colors.textPrimary }]}>{firstOption.label}</Text>
                {selectedValue === firstOption.value && (
                  <Ionicons name="checkmark" size={20} color={colors.primary} />
                )}
              </TouchableOpacity>
            )}
            {options.length === 0 && !firstOption ? (
              <View style={styles.pickerEmpty}>
                <Text style={[styles.pickerEmptyText, { color: colors.textMuted }]}>{emptyMessage ?? 'No options'}</Text>
              </View>
            ) : (
              options.map((opt) => (
                <TouchableOpacity
                  key={String(opt.value)}
                  style={[
                    styles.pickerItem,
                    selectedValue === opt.value && styles.pickerItemSelected,
                    { borderBottomColor: colors.cardBorder },
                    opt.disabled && { opacity: 0.5 },
                  ]}
                  onPress={() => {
                    if (opt.disabled) return;
                    handleSelect(opt.value);
                  }}
                  disabled={opt.disabled}
                >
                  <Text
                    style={[
                      styles.pickerItemText,
                      { color: opt.disabled ? colors.textMuted : colors.textPrimary },
                    ]}
                  >
                    {opt.label}
                  </Text>
                  {selectedValue === opt.value && (
                    <Ionicons name="checkmark" size={20} color={colors.primary} />
                  )}
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
