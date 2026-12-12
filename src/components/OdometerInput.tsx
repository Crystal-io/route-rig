import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';

interface Props {
  value: string;
  onChange: (v: string) => void;
  previousValue?: string; // last known odometer for validation
}

const MAX_JUMP = 500;

function validate(val: string, prev: string | undefined): string | null {
  const n = parseInt(val, 10);
  if (isNaN(n)) return null;
  if (prev !== undefined && prev !== '') {
    const p = parseInt(prev, 10);
    if (!isNaN(p)) {
      if (n < p) return `↑ Must be ≥ ${p}`;
      if (n > p + MAX_JUMP) return `↑ Max +${MAX_JUMP} km from ${p}`;
    }
  }
  return null;
}

export default function OdometerInput({ value, onChange, previousValue }: Props) {
  const error = validate(value, previousValue);
  const num = parseInt(value, 10);

  function step(delta: number) {
    const base = isNaN(num) ? (previousValue ? parseInt(previousValue, 10) || 0 : 0) : num;
    const next = base + delta;
    if (next >= 0) onChange(String(next));
  }

  return (
    <View>
      <View style={styles.row}>
        <TouchableOpacity style={styles.stepBtn} onPress={() => step(-1)}>
          <Text style={styles.stepTxt}>−1</Text>
        </TouchableOpacity>
        <TextInput
          value={value}
          onChangeText={onChange}
          keyboardType="numeric"
          placeholder="1072355"
          style={[styles.input, error ? styles.inputErr : null]}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity style={styles.stepBtn} onPress={() => step(1)}>
          <Text style={styles.stepTxt}>+1</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.stepBtn} onPress={() => step(10)}>
          <Text style={styles.stepTxt}>+10</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.stepBtn} onPress={() => step(50)}>
          <Text style={styles.stepTxt}>+50</Text>
        </TouchableOpacity>
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  input: {
    flex: 1,
    borderWidth: 1, borderColor: '#ccc', borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 6, fontSize: 14, backgroundColor: '#fff',
    textAlign: 'center',
  },
  inputErr: { borderColor: '#e53935' },
  stepBtn: {
    backgroundColor: '#e3f2fd', borderRadius: 5,
    paddingHorizontal: 6, paddingVertical: 6,
  },
  stepTxt: { fontSize: 11, color: '#1565C0', fontWeight: '700' },
  error: { fontSize: 11, color: '#e53935', marginTop: 2 },
});
