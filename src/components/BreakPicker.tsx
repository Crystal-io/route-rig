import React from 'react';
import { View, Text, TouchableOpacity, TextInput, StyleSheet } from 'react-native';

const PRESETS = [0, 15, 30, 45, 60, 90];

interface Props {
  value: string; // minutes as string
  onChange: (v: string) => void;
}

export default function BreakPicker({ value, onChange }: Props) {
  const num = parseInt(value, 10);

  return (
    <View>
      <View style={styles.row}>
        {PRESETS.map(p => (
          <TouchableOpacity
            key={p}
            style={[styles.chip, num === p && styles.chipActive]}
            onPress={() => onChange(String(p))}
          >
            <Text style={[styles.chipTxt, num === p && styles.chipTxtActive]}>
              {p === 0 ? 'No break' : `${p}m`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <TextInput
        value={value}
        onChangeText={onChange}
        keyboardType="numeric"
        placeholder="Custom min"
        style={styles.custom}
        autoCapitalize="none"
        autoCorrect={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 6 },
  chip: {
    borderWidth: 1, borderColor: '#1565C0', borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 5, backgroundColor: '#fff',
  },
  chipActive: { backgroundColor: '#1565C0' },
  chipTxt: { color: '#1565C0', fontSize: 12, fontWeight: '600' },
  chipTxtActive: { color: '#fff' },
  custom: {
    borderWidth: 1, borderColor: '#ccc', borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 5, fontSize: 13, backgroundColor: '#fff',
  },
});
