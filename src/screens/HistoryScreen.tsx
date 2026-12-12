import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, Alert,
  RefreshControl, TextInput,
} from 'react-native';
import { DagstaatForm } from '../types';
import { getAllDagstaten, deleteDagstaat } from '../storage/db';
import { useLang } from '../i18n/LanguageContext';

interface Props {
  onOpen: (form: DagstaatForm) => void;
  refreshTrigger?: number;
}

function formatDate(iso: string) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('nl-NL', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch { return iso; }
}

export default function HistoryScreen({ onOpen, refreshTrigger }: Props) {
  const { t } = useLang();
  const [items, setItems] = useState<DagstaatForm[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try { setItems(await getAllDagstaten()); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load, refreshTrigger]);

  async function handleDelete(item: DagstaatForm) {
    Alert.alert(
      t.deleteTitle,
      `${item.naam} ${formatDate(item.datum)} ${t.deleteMsg}`,
      [
        { text: t.deleteCancelBtn, style: 'cancel' },
        {
          text: t.deleteConfirmBtn, style: 'destructive',
          onPress: async () => { await deleteDagstaat(item.id); load(); },
        },
      ]
    );
  }

  const filtered = query.trim()
    ? items.filter(i =>
        i.naam.toLowerCase().includes(query.toLowerCase()) ||
        i.kenteken.toLowerCase().includes(query.toLowerCase()) ||
        i.datum.includes(query)
      )
    : items;

  if (items.length === 0 && !loading) {
    return (
      <View style={s.empty}>
        <Text style={s.emptyIcon}>📂</Text>
        <Text style={s.emptyTxt}>{t.historyEmpty}</Text>
        <Text style={s.emptyHint}>{t.historyEmptyHint}</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={s.searchBar}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t.historySearch}
          style={s.searchInput}
          autoCapitalize="none"
          clearButtonMode="while-editing"
        />
      </View>
      <FlatList
        style={s.list}
        contentContainerStyle={s.listContent}
        data={filtered}
        keyExtractor={i => i.id}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        renderItem={({ item }) => (
          <TouchableOpacity style={s.card} onPress={() => onOpen(item)}>
            <View style={s.cardLeft}>
              <Text style={s.cardDate}>📅 {formatDate(item.datum)}</Text>
              <Text style={s.cardName}>{item.naam || '—'}</Text>
              <Text style={s.cardSub}>
                {item.kenteken}  •  Week {item.weekNr}  •  {item.rows.length} {t.historyRitten}
              </Text>
              {(item.beginstandKm && item.eindstandKm) ? (
                <Text style={s.cardKm}>
                  🛣 {(parseFloat(item.eindstandKm) - parseFloat(item.beginstandKm)).toFixed(0)} {t.historyKmGereden}
                </Text>
              ) : null}
            </View>
            <TouchableOpacity style={s.deleteBtn} onPress={() => handleDelete(item)}>
              <Text style={s.deleteTxt}>🗑</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  searchBar: { backgroundColor: '#fff', paddingHorizontal: 14, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#e0e0e0' },
  searchInput: {
    backgroundColor: '#f0f4f8', borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 8, fontSize: 14,
  },
  list: { flex: 1, backgroundColor: '#f0f4f8' },
  listContent: { padding: 14 },
  card: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14,
    marginBottom: 10, flexDirection: 'row', alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 5, elevation: 2,
  },
  cardLeft: { flex: 1 },
  cardDate: { fontSize: 13, color: '#888', marginBottom: 2 },
  cardName: { fontSize: 16, fontWeight: '700', color: '#1a1a1a' },
  cardSub: { fontSize: 12, color: '#666', marginTop: 2 },
  cardKm: { fontSize: 12, color: '#1565C0', fontWeight: '600', marginTop: 4 },
  deleteBtn: { padding: 8 },
  deleteTxt: { fontSize: 20 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f0f4f8', padding: 30 },
  emptyIcon: { fontSize: 60, marginBottom: 16 },
  emptyTxt: { fontSize: 18, fontWeight: '600', color: '#333', textAlign: 'center' },
  emptyHint: { fontSize: 13, color: '#888', textAlign: 'center', marginTop: 8 },
});
