import React, { useState } from 'react';
import { View, TouchableOpacity, Text, Platform, StyleSheet } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';

interface Props {
  value: string; // "HH:MM" or ""
  onChange: (v: string) => void;
  required?: boolean; // red border when empty
  /** When set, label is rendered inside the button on the left (unified control) */
  label?: string;
}

function now(): Date {
  return new Date();
}

function parseTime(v: string): Date {
  const d = new Date();
  if (v) {
    const [h, m] = v.split(':').map(Number);
    if (!isNaN(h) && !isNaN(m)) d.setHours(h, m, 0, 0);
  }
  return d;
}

function fmt(d: Date): string {
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

export default function TimePicker({ value, onChange, required, label }: Props) {
  const [show, setShow] = useState(false);

  function handlePress() {
    if (!value) onChange(fmt(now()));
    setShow(true);
  }

  return (
    <View>
      <TouchableOpacity
        style={[
          styles.btn,
          label && styles.btnWithLabel,
          required && !value && styles.btnRequired,
        ]}
        onPress={handlePress}
        activeOpacity={0.75}
      >
        {label ? (
          <>
            <View style={styles.labelSide}>
              <Text style={styles.labelTxt}>{label}</Text>
              {required && <Text style={styles.labelStar}>*</Text>}
            </View>
            <View style={styles.divider} />
            <Text style={[styles.valueTxt, !value && styles.placeholder]}>
              {value || 'HH:MM'}
            </Text>
          </>
        ) : (
          <Text style={[styles.valueTxt, !value && styles.placeholder]}>
            {value || 'HH:MM'}
          </Text>
        )}
        <Text style={styles.icon}>🕐</Text>
      </TouchableOpacity>
      {show && (
        <DateTimePicker
          value={parseTime(value)}
          mode="time"
          is24Hour
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(_, date) => {
            setShow(false);
            if (date) onChange(fmt(date));
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  btn: {
    borderWidth: 1, borderColor: '#ccc', borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 9, backgroundColor: '#fff',
    flexDirection: 'row', alignItems: 'center', gap: 8,
    minHeight: 40,
  },
  btnWithLabel: {
    paddingHorizontal: 0, paddingVertical: 0,
    overflow: 'hidden',
    gap: 0,
  },
  btnRequired: { borderColor: '#e53935', borderWidth: 1.5 },

  // Label side (inside unified button)
  labelSide: {
    flexDirection: 'row', alignItems: 'center', gap: 2,
    backgroundColor: '#e8f0fe',
    paddingHorizontal: 10, paddingVertical: 10,
    alignSelf: 'stretch', justifyContent: 'center',
  },
  labelTxt: {
    fontSize: 10, fontWeight: '700', color: '#1565C0',
    textTransform: 'uppercase', letterSpacing: 0.3,
  },
  labelStar: { fontSize: 11, color: '#e53935', fontWeight: '700' },
  divider: { width: 1, height: 20, backgroundColor: '#dde3f0' },

  // Value + icon
  valueTxt: {
    flex: 1, fontSize: 17, color: '#1a1a1a', fontWeight: '600',
    textAlign: 'center',
    paddingHorizontal: 6,
  },
  placeholder: { color: '#b0bec5', fontWeight: '400' },
  icon: { fontSize: 16, paddingRight: 10 },
});
