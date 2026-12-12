import React, { useState, useEffect } from 'react';
import { View, TextInput, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { getAllDagstaten } from '../storage/db';

interface Props {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}

export default function LocationInput({ value, onChange, placeholder }: Props) {
  const [allLocations, setAllLocations] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showDrop, setShowDrop] = useState(false);

  useEffect(() => {
    getAllDagstaten().then(forms => {
      const locs = new Set<string>();
      forms.forEach(f => f.rows.forEach(r => {
        if (r.plaatsnaam.trim()) locs.add(r.plaatsnaam.trim());
      }));
      setAllLocations(Array.from(locs).sort());
    }).catch(() => {});
  }, []);

  function filter(text: string): string[] {
    const q = text.trim().toLowerCase();
    if (!q) return allLocations.slice(0, 8);
    return allLocations.filter(l => l.toLowerCase().includes(q)).slice(0, 8);
  }

  function handleChange(text: string) {
    onChange(text);
    const s = filter(text);
    setSuggestions(s);
    setShowDrop(s.length > 0);
  }

  function handleFocus() {
    const s = filter(value);
    if (s.length > 0) { setSuggestions(s); setShowDrop(true); }
  }

  function handleBlur() {
    setTimeout(() => setShowDrop(false), 150);
  }

  function select(loc: string) {
    onChange(loc);
    setShowDrop(false);
  }

  return (
    <View style={styles.wrap}>
      <TextInput
        value={value}
        onChangeText={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        placeholder={placeholder ?? 'CTT-A'}
        style={styles.input}
        autoCapitalize="characters"
        autoCorrect={false}
      />
      {showDrop && (
        <View style={styles.drop}>
          {suggestions.map(s => (
            <TouchableOpacity key={s} style={styles.item} onPress={() => select(s)}>
              <Text style={styles.itemTxt}>📍 {s}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'relative', zIndex: 10 },
  input: {
    borderWidth: 1, borderColor: '#ccc', borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 6, fontSize: 14, backgroundColor: '#fff',
  },
  drop: {
    position: 'absolute', top: '100%', left: 0, right: 0,
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#ccc',
    borderRadius: 6, zIndex: 100, elevation: 10,
    shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 6,
    maxHeight: 220,
  },
  item: { paddingHorizontal: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  itemTxt: { fontSize: 14, color: '#333' },
});
