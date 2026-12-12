import React, { useState } from 'react';
import { View, TouchableOpacity, Text, Platform, StyleSheet } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';

interface Props {
  value: string; // "HH:MM" or ""
  onChange: (v: string) => void;
  required?: boolean;
  /** If set, renders a full-width label-left / value-right row instead of a compact button */
  label?: string;
}

function now(): Date { return new Date(); }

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

  const isEmpty = !value;
  const showRequired = required && isEmpty;

  return (
    <View>
      {label ? (
        /* ── Full-width tap row (label left, value right) ── */
        <TouchableOpacity
          style={[styles.row, showRequired && styles.rowRequired]}
          onPress={handlePress}
          activeOpacity={0.7}
        >
          <Text style={styles.rowLabel}>
            {label}
            {required && <Text style={styles.rowStar}> *</Text>}
          </Text>
          <Text style={[styles.rowValue, isEmpty && styles.rowPlaceholder]}>
            {value || '— : —'}
          </Text>
          <Text style={styles.rowCaret}>{isEmpty ? '🕐' : '✎'}</Text>
        </TouchableOpacity>
      ) : (
        /* ── Compact button (original usage) ── */
        <TouchableOpacity
          style={[styles.btn, showRequired && styles.btnRequired]}
          onPress={handlePress}
          activeOpacity={0.75}
        >
          <Text style={[styles.btnValue, isEmpty && styles.btnPlaceholder]}>
            {value || 'HH:MM'}
          </Text>
          <Text style={styles.btnIcon}>🕐</Text>
        </TouchableOpacity>
      )}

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
  /* ── Full-width row ─────────────────────────── */
  row: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10, borderWidth: 1, borderColor: '#dde3f0',
    paddingHorizontal: 14, paddingVertical: 12,
    minHeight: 50, marginBottom: 10,
  },
  rowRequired: {
    borderColor: '#e53935', borderLeftWidth: 3,
  },
  rowLabel: {
    flex: 1, fontSize: 14, color: '#444', fontWeight: '500',
  },
  rowStar: { color: '#e53935', fontWeight: '700', fontSize: 14 },
  rowValue: {
    fontSize: 22, fontWeight: '700', color: '#1565C0', letterSpacing: 0.5,
    marginRight: 10,
  },
  rowPlaceholder: { color: '#c5cfe0', fontSize: 20, fontWeight: '400' },
  rowCaret: { fontSize: 15, color: '#90a4ae' },

  /* ── Compact button ─────────────────────────── */
  btn: {
    borderWidth: 1, borderColor: '#ccc', borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 9, backgroundColor: '#fff',
    flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40,
  },
  btnRequired: { borderColor: '#e53935', borderWidth: 1.5 },
  btnValue: { flex: 1, fontSize: 16, color: '#1a1a1a', fontWeight: '600', textAlign: 'center' },
  btnPlaceholder: { color: '#b0bec5', fontWeight: '400' },
  btnIcon: { fontSize: 16 },
});
