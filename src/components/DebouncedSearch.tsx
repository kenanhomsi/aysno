import React, { useState, useEffect, useRef } from 'react';
import { TextInput, TextInputProps, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { useDebounce } from '../utils/debounce';

interface DebouncedSearchProps extends Omit<TextInputProps, 'onChangeText'> {
  value: string;
  onChangeText: (text: string) => void;
  debounceMs?: number;
  containerStyle?: ViewStyle;
  inputStyle?: TextStyle;
}

/**
 * Debounced search input component
 * Delays onChangeText callback until user stops typing
 */
export default function DebouncedSearch({
  value,
  onChangeText,
  debounceMs = 300,
  containerStyle,
  inputStyle,
  ...textInputProps
}: DebouncedSearchProps) {
  const [localValue, setLocalValue] = useState(value);
  const debouncedOnChange = useDebounce(onChangeText, debounceMs);

  // Update local value when prop changes (e.g., from filter reset)
  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleChangeText = (text: string) => {
    setLocalValue(text);
    debouncedOnChange(text);
  };

  return (
    <TextInput
      {...textInputProps}
      value={localValue}
      onChangeText={handleChangeText}
      style={[styles.input, inputStyle]}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
  },
});
