import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Platform,
  ViewStyle,
  TextStyle,
  StyleProp,
} from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';

type ThemeColors = {
  textPrimary: string;
  textMuted: string;
  cardBg: string;
  cardBorder: string;
  primary?: string;
  surface?: string;
};

type DatePickerFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  colors: ThemeColors;
  containerStyle?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
  inputStyle?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  placeholderColor?: string;
  startTextAlign?: TextStyle;
  editable?: boolean;
};

const DEFAULT_PLACEHOLDER = '#6b7280';

const formatDate = (date: Date) => date.toISOString().split('T')[0];

const parseDate = (value: string) => {
  if (!value) return new Date();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
};

export default function DatePickerField({
  label,
  value,
  onChange,
  placeholder,
  colors,
  containerStyle,
  labelStyle,
  inputStyle,
  textStyle,
  placeholderColor = DEFAULT_PLACEHOLDER,
  startTextAlign,
  editable = true,
}: DatePickerFieldProps) {
  const [iosVisible, setIosVisible] = useState(false);
  const [tempDate, setTempDate] = useState<Date>(parseDate(value));
  const [active, setActive] = useState(false);
  const isAndroid = Platform.OS === 'android';
  const isIOS = Platform.OS === 'ios';
  const isWeb = Platform.OS === 'web';

  const displayValue = useMemo(() => value || placeholder || 'Select date', [placeholder, value]);

  const openPicker = () => {
    const initialDate = parseDate(value);
    setTempDate(initialDate);
    setActive(true);

    if (isWeb && typeof document !== 'undefined') {
      const input = document.createElement('input');
      input.type = 'date';
      input.value = formatDate(initialDate);

      Object.assign(input.style, {
        position: 'fixed',
        top: '50%',
        left: '50%',
        opacity: '0',
        pointerEvents: 'auto',
        width: '1px',
        height: '1px',
        zIndex: '99999',
      });

      document.body.appendChild(input);

      let closed = false;
      const cleanup = () => {
        if (closed) return;
        closed = true;
        setActive(false);
        if (input.parentNode) {
          input.parentNode.removeChild(input);
        }
      };

      const closeTimer = setTimeout(cleanup, 10000);

      input.addEventListener(
        'change',
        (event) => {
          const target = event.target as HTMLInputElement | null;
          if (target?.value) {
            onChange(target.value);
          }
          clearTimeout(closeTimer);
          cleanup();
        },
        { once: true }
      );

      // Focus and open picker in next frame to avoid immediate blur/close
      requestAnimationFrame(() => {
        input.focus({ preventScroll: true });
        if (typeof (input as any).showPicker === 'function') {
          (input as any).showPicker();
        } else {
          input.click();
        }
      });

      return;
    }

    if (isAndroid) {
      DateTimePickerAndroid.open({
        mode: 'date',
        value: initialDate,
        is24Hour: true,
        onChange: (event, selectedDate) => {
          if (event.type === 'set' && selectedDate) {
            onChange(formatDate(selectedDate));
          }
          setActive(false);
        },
      });
      return;
    }

    setIosVisible(true);
  };

  const confirmIos = () => {
    onChange(formatDate(tempDate));
    setIosVisible(false);
    setActive(false);
  };

  return (
    <View style={containerStyle}>
      <Text style={[styles.label, labelStyle, { color: colors.textMuted }]}>{label}</Text>

      <TouchableOpacity
        activeOpacity={0.8}
        onPress={editable ? openPicker : undefined}
        disabled={!editable}
        style={[
          styles.input,
          inputStyle,
          active && styles.inputActive,
          { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
          !editable && { opacity: 0.5 },
        ]}
      >
        <Text
          style={[
            styles.valueText,
            textStyle,
            startTextAlign,
            value ? { color: colors.textPrimary } : { color: placeholderColor },
          ]}
        >
          {displayValue}
        </Text>
        <Ionicons name="calendar-outline" size={18} color={colors.textMuted} />
      </TouchableOpacity>

      {isIOS && (
        <Modal
          transparent
          animationType="fade"
          visible={iosVisible}
          onRequestClose={() => setIosVisible(false)}
        >
          <View style={styles.iosBackdrop}>
            <View
              style={[
                styles.iosSheet,
                { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
              ]}
            >
              <DateTimePicker
                value={tempDate}
                mode="date"
                display="spinner"
                onChange={(_, selectedDate) => selectedDate && setTempDate(selectedDate)}
                textColor={colors.textPrimary}
              />

              <View style={styles.iosActions}>
                <TouchableOpacity
                  onPress={() => {
                    setIosVisible(false);
                    setActive(false);
                  }}
                  style={styles.iosButton}
                >
                  <Text style={[styles.iosButtonText, { color: colors.textMuted }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={confirmIos} style={styles.iosButton}>
                  <Text style={[styles.iosButtonText, { color: colors.primary || '#4f46e5' }]}>
                    Done
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 12,
    marginBottom: 4,
  },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  inputActive: {
    borderColor: '#4f46e5',
    shadowColor: '#4f46e5',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  valueText: {
    fontSize: 13,
    flex: 1,
  },
  iosBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  iosSheet: {
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    width: '90%',
    maxWidth: 380,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  iosActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    paddingHorizontal: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(148, 163, 184, 0.25)',
  },
  iosButton: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  iosButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});

