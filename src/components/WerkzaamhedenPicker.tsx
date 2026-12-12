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

// Per-option color overrides (border inactive / bg active / text active)
const COLORS: Record<string, { border: string; activeBg: string; activeBorder: string; activeText: string; inactiveText: string; inactiveBg: string }> = {
  start:    { inactiveBg: '#f1faf4', border: '#43a047', activeBg: '#2e7d32', activeBorder: '#1b5e20', activeText: '#fff', inactiveText: '#2e7d32' },
  stop:     { inactiveBg: '#fff5f5', border: '#e53935', activeBg: '#c62828', activeBorder: '#b71c1c', activeText: '#fff', inactiveText: '#c62828' },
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
            const c = COLORS[opt];
            return (
              <TouchableOpacity
                key={opt}
                style={[
                  styles.chip,
                  c ? { borderColor: c.border, backgroundColor: c.inactiveBg } : null,
                  active && (c
                    ? { backgroundColor: c.activeBg, borderColor: c.activeBorder }
                    : styles.chipActive),
                ]}
                onPress={() => toggle(opt)}
                activeOpacity={0.7}
              >
                <Text style={styles.chipIcon}>{ICONS[opt]}</Text>
                <Text style={[
                  styles.chipText,
                  c ? { color: c.inactiveText } : null,
                  active && (c ? { color: c.activeText } : styles.chipTextActive),
                ]}>
                  {opt.charAt(0).toUpperCase() + opt.slice(1)}
                </Text>
                {active && <Text style={[styles.check, c ? { color: c.activeText } : null]}>✓</Text>}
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
