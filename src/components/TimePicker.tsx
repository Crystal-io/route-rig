import React, { useState } from 'react';
import { View, TouchableOpacity, Text, Platform, StyleSheet } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';

interface Props {
  value: string; // "HH:MM" or ""
  onChange: (v: string) => void;
  required?: boolean; // show red border when empty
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

export default function TimePicker({ value, onChange, required }: Props) {
  const [show, setShow] = useState(false);

  function handlePress() {
    if (!value) onChange(fmt(now()));
    setShow(true);
  }

  return (
    <View>
      <TouchableOpacity
        style={[styles.btn, required && !value && styles.btnRequired]}
        onPress={handlePress}
      >
        <Text style={[styles.txt, !value && styles.placeholder]}>{value || 'HH:MM'}</Text>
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
    borderWidth: 1, borderColor: '#ccc', borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 8, backgroundColor: '#fff',
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    minHeight: 36,
  },
  btnRequired: { borderColor: '#e53935', borderWidth: 1.5 },
  txt: { fontSize: 15, color: '#333', fontWeight: '500' },
  placeholder: { color: '#aaa' },
  icon: { fontSize: 15 },
});
