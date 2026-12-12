import React from 'react';
import { TextInput, StyleSheet, TextInputProps } from 'react-native';

interface Props extends Omit<TextInputProps, 'value' | 'onChangeText'> {
  value: string;
  onChangeText: (v: string) => void;
}

export default function TimeInput({ value, onChangeText, style, ...rest }: Props) {
  function handleChange(text: string) {
    // Strip everything except digits
    const digits = text.replace(/\D/g, '').slice(0, 4);

    // Detect deletion: if the new digit count < current digit count, user is deleting
    const currentDigits = value.replace(/\D/g, '');
    if (digits.length < currentDigits.length) {
      // Just output the reduced digits without colon so cursor doesn't jump
      onChangeText(digits.length <= 2 ? digits : digits.slice(0, 2) + ':' + digits.slice(2));
      return;
    }

    // Insertion: auto-insert colon after first 2 digits
    if (digits.length <= 2) {
      onChangeText(digits);
    } else {
      onChangeText(digits.slice(0, 2) + ':' + digits.slice(2));
    }
  }

  return (
    <TextInput
      value={value}
      onChangeText={handleChange}
      placeholder="HH:MM"
      keyboardType="numeric"
      maxLength={5}
      style={[styles.input, style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 14,
    backgroundColor: '#fff',
  },
});
