import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';

// Pairs laid out 2 per row: start/stop, couple/decouple, pick up/drop off
const PAIRS: [string, string][] = [
  ['start', 'stop'],
  ['couple', 'decouple'],
  ['pick up', 'drop off'],
];
const ALL_OPTIONS = PAIRS.flat();

interface Props {
  value: string; // comma-separated
  onChange: (v: string) => void;
}

const ICONS: Record<string, string> = {
  start: '▶️',
  stop: '⏹️',
  couple: '🔗',
  decouple: '⛓️‍💥',
  'pick up': '📦',
  'drop off': '🏁',
};

export default function WerkzaamhedenPicker({ value, onChange }: Props) {
  const selected = value ? value.split(',').map(s => s.trim()).filter(Boolean) : [];

  function toggle(opt: string) {
    if (selected.includes(opt)) {
      onChange(selected.filter(s => s !== opt).join(', '));
    } else {
      onChange([...selected, opt].join(', '));
    }
  }

  return (
    <View style={styles.grid}>
      {PAIRS.map(([a, b]) => (
        <View key={a} style={styles.pairRow}>
          {[a, b].map(opt => {
            const active = selected.includes(opt);
            return (
              <TouchableOpacity
                key={opt}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => toggle(opt)}
                activeOpacity={0.7}
              >
                <Text style={styles.chipIcon}>{ICONS[opt]}</Text>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {opt.charAt(0).toUpperCase() + opt.slice(1)}
                </Text>
                {active && <Text style={styles.check}>✓</Text>}
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: 8 },
  pairRow: { flexDirection: 'row', gap: 8 },
  chip: {
    flex: 1,
    borderWidth: 1.5, borderColor: '#1565C0', borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 12,
    backgroundColor: '#f0f4ff',
    flexDirection: 'row', alignItems: 'center', gap: 6,
  },
  chipActive: { backgroundColor: '#1565C0', borderColor: '#0d47a1' },
  chipIcon: { fontSize: 18 },
  chipText: { flex: 1, color: '#1565C0', fontSize: 14, fontWeight: '700' },
  chipTextActive: { color: '#fff' },
  check: { color: '#fff', fontSize: 14, fontWeight: '900' },
});
