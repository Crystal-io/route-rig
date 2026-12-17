import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, Alert,
  RefreshControl, TextInput, ActivityIndicator, ScrollView, BackHandler,
} from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as MailComposer from 'expo-mail-composer';
import * as FileSystem from 'expo-file-system';
import { DagstaatForm, TripRow } from '../types';
import { getAllDagstaten, deleteDagstaat, saveDagstaat } from '../storage/db';
import { getProfile } from '../storage/profile';
import { buildPdfHtml } from '../pdf/template';
import { useLang } from '../i18n/LanguageContext';
import { computeDayState, findPreviousKm } from '../utils/dayState';
import { extractKmFromRows, toDateStr } from '../utils/dayForm';
import EventSummaryCard from '../components/EventSummaryCard';
import TripRowCard from '../components/TripRowCard';
import NewEventForm from '../components/NewEventForm';

interface Props {
  /** Called only when user explicitly taps "Volledig bewerken" */
  onOpen?: (form: DagstaatForm) => void;
  refreshTrigger?: number;
  /** Called after an event is added to a day's card from this screen */
  onSaved?: () => void;
}

function formatDate(iso: string) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('nl-NL', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch { return iso; }
}

// Local calendar date, not UTC (see utils/dayForm.ts) — only used as a fallback when a day has no date yet
function todayStr() { return toDateStr(new Date()); }

async function deletePdf(uri: string) {
  try { await FileSystem.deleteAsync(uri, { idempotent: true }); } catch {}
}

export default function HistoryScreen({ onOpen, refreshTrigger, onSaved }: Props) {
  const { t } = useLang();
  const [items, setItems] = useState<DagstaatForm[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState('');

  // ── Detail view state ──────────────────────────────────────────────────────
  const [selectedItem, setSelectedItem] = useState<DagstaatForm | null>(null);
  const [localForm, setLocalForm] = useState<DagstaatForm | null>(null);
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [addingEvent, setAddingEvent] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try { setItems(await getAllDagstaten()); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load, refreshTrigger]);

  // Android hardware/gesture back closes the day's card instead of leaving the screen
  useEffect(() => {
    if (!selectedItem) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setSelectedItem(null);
      return true;
    });
    return () => sub.remove();
  }, [selectedItem]);

  // ── PDF / Email helpers ────────────────────────────────────────────────────
  async function generatePdf(item: DagstaatForm): Promise<string> {
    const html = buildPdfHtml(item);
    const { uri } = await Print.printToFileAsync({ html });
    return uri;
  }

  async function handlePdf(item: DagstaatForm) {
    setBusy(true); let uri = '';
    try {
      uri = await generatePdf(item);
      await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: t.pdfDialogTitle });
    } catch (e: any) { Alert.alert(t.alertError, e.message); }
    finally { setBusy(false); if (uri) deletePdf(uri); }
  }

  async function handleEmail(item: DagstaatForm) {
    const avail = await MailComposer.isAvailableAsync();
    if (!avail) { Alert.alert(t.alertEmailUnavail, t.alertEmailUnavailMsg); return; }
    setBusy(true); let uri = '';
    try {
      uri = await generatePdf(item);
      const dateLabel = item.datum || todayStr();
      const profile = await getProfile();
      await MailComposer.composeAsync({
        recipients: profile.emailTo ? [profile.emailTo] : [],
        subject: `${t.emailSubject} ${item.naam} - ${dateLabel}`,
        body: t.emailBody(item.naam, dateLabel),
        attachments: [uri],
      });
    } catch (e: any) { Alert.alert(t.alertError, e.message); }
    finally { setBusy(false); if (uri) setTimeout(() => deletePdf(uri), 10000); }
  }

  async function handleDelete(item: DagstaatForm) {
    Alert.alert(
      t.deleteTitle,
      `${item.naam} ${formatDate(item.datum)} ${t.deleteMsg}`,
      [
        { text: t.deleteCancelBtn, style: 'cancel' },
        {
          text: t.deleteConfirmBtn, style: 'destructive',
          onPress: async () => {
            await deleteDagstaat(item.id);
            if (selectedItem?.id === item.id) setSelectedItem(null);
            load();
          },
        },
      ]
    );
  }

  // ── Detail view: event editing ─────────────────────────────────────────────
  function openDetail(item: DagstaatForm) {
    setSelectedItem(item);
    setLocalForm(item);
    setEditingRowId(null);
    setAddingEvent(false);
  }

  function updateRow(idx: number, row: TripRow) {
    if (!localForm) return;
    const rows = [...localForm.rows];
    rows[idx] = row;
    // Auto-sync daily begin/end KM from rows, same as FormScreen
    const { begin, eind } = extractKmFromRows(rows);
    const updated = {
      ...localForm, rows, beginstandKm: begin, eindstandKm: eind, updatedAt: new Date().toISOString(),
    };
    setLocalForm(updated);
    // Persist immediately
    saveDagstaat(updated).then(() => {
      setItems(prev => prev.map(i => i.id === updated.id ? updated : i));
    });
  }

  function addEventRow(row: TripRow) {
    if (!localForm) return;
    const rows = [...localForm.rows, row];
    const { begin, eind } = extractKmFromRows(rows);
    const updated = {
      ...localForm, rows, beginstandKm: begin, eindstandKm: eind, updatedAt: new Date().toISOString(),
    };
    setLocalForm(updated);
    setAddingEvent(false);
    saveDagstaat(updated).then(() => {
      setItems(prev => prev.map(i => i.id === updated.id ? updated : i));
      onSaved?.();
    });
  }

  function deleteRow(idx: number) {
    if (!localForm || localForm.rows.length <= 1) return;
    const rows = localForm.rows.filter((_, i) => i !== idx);
    const { begin, eind } = extractKmFromRows(rows);
    const updated = {
      ...localForm, rows, beginstandKm: begin, eindstandKm: eind, updatedAt: new Date().toISOString(),
    };
    setLocalForm(updated);
    saveDagstaat(updated).then(() => {
      setItems(prev => prev.map(i => i.id === updated.id ? updated : i));
    });
    setEditingRowId(null);
  }

  // ── DETAIL VIEW ────────────────────────────────────────────────────────────
  if (selectedItem && localForm) {
    const savedRows = localForm.rows.filter(r => r.werkzaamheden);
    const sortedRows = [...savedRows].sort((a, b) => {
      const ta = a.aankomsttijd || a.vertrektijd || '';
      const tb = b.aankomsttijd || b.vertrektijd || '';
      return ta.localeCompare(tb);
    });
    const dayState = computeDayState(localForm.rows);
    // Stop ends the day — nothing may follow it
    const canAddEvent = dayState.phase !== 'done';

    return (
      <View style={{ flex: 1, backgroundColor: '#f0f4f8' }}>
        {/* Header — no in-app back button: Android's own back gesture/button closes this card */}
        <View style={s.detailHeader}>
          <View style={s.detailMeta}>
            <Text style={s.detailDate}>{formatDate(localForm.datum)}</Text>
            <Text style={s.detailName} numberOfLines={1}>{localForm.naam}</Text>
          </View>
          <View style={s.detailActions}>
            {canAddEvent && (
              <TouchableOpacity
                onPress={() => setAddingEvent(a => !a)}
                style={[s.detailActBtn, addingEvent && s.detailActBtnActive]}
              >
                <Text style={s.detailActIcon}>➕</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={() => handlePdf(localForm)} disabled={busy} style={s.detailActBtn}>
              <Text style={s.detailActIcon}>📄</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleEmail(localForm)} disabled={busy} style={s.detailActBtn}>
              <Text style={s.detailActIcon}>✉️</Text>
            </TouchableOpacity>
            {onOpen && (
              <TouchableOpacity onPress={() => { onOpen(localForm); }} style={s.detailActBtn}>
                <Text style={s.detailActIcon}>✏️</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {busy && (
          <View style={s.busyBar}>
            <ActivityIndicator size="small" color="#1565C0" />
            <Text style={s.busyTxt}>{t.pdfLoading}</Text>
          </View>
        )}

        <ScrollView contentContainerStyle={s.detailContent}>
          {sortedRows.length === 0 && (
            <Text style={s.detailEmpty}>{t.historyDetailNoEvents}</Text>
          )}
          {sortedRows.map((row, sortIdx) => {
            const idx = localForm.rows.indexOf(row);
            return editingRowId === row.id ? (
              <View key={row.id}>
                <TripRowCard
                  row={row}
                  index={idx}
                  previousKm={findPreviousKm(localForm.rows, idx)}
                  suggestedActivities={[]}
                  onChange={r => updateRow(idx, r)}
                  onDelete={() => deleteRow(idx)}
                  canDelete={savedRows.length > 1}
                  isFirstEvent={sortIdx === 0}
                  isLastEvent={sortIdx === sortedRows.length - 1}
                />
                <TouchableOpacity style={s.doneEditBtn} onPress={() => setEditingRowId(null)}>
                  <Text style={s.doneEditTxt}>{t.historyDone}</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <EventSummaryCard
                key={row.id}
                row={row}
                isLast={sortIdx === sortedRows.length - 1}
                onEdit={() => setEditingRowId(row.id)}
              />
            );
          })}
          {canAddEvent && addingEvent && (
            <NewEventForm
              dayState={dayState}
              previousKm={findPreviousKm(localForm.rows, localForm.rows.length)}
              onSave={addEventRow}
            />
          )}
        </ScrollView>
      </View>
    );
  }

  // ── LIST VIEW ──────────────────────────────────────────────────────────────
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
      {busy && (
        <View style={s.busyBar}>
          <ActivityIndicator size="small" color="#1565C0" />
          <Text style={s.busyTxt}>{t.pdfLoading}</Text>
        </View>
      )}
      <FlatList
        style={s.list}
        contentContainerStyle={s.listContent}
        data={filtered}
        keyExtractor={i => i.id}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        renderItem={({ item }) => {
          const km = (item.beginstandKm && item.eindstandKm)
            ? (parseFloat(item.eindstandKm) - parseFloat(item.beginstandKm)).toFixed(0)
            : null;
          return (
            <View style={s.card}>
              <TouchableOpacity style={s.cardBody} onPress={() => openDetail(item)} activeOpacity={0.7}>
                <Text style={s.cardDate}>📅 {formatDate(item.datum)}</Text>
                <Text style={s.cardName}>{item.naam || '—'}</Text>
                <Text style={s.cardSub}>
                  {item.kenteken}  •  {t.weekLabel} {item.weekNr}  •  {item.rows.filter(r => r.werkzaamheden).length} {t.historyRitten}
                </Text>
                {km ? <Text style={s.cardKm}>🛣 {km} {t.historyKmGereden}</Text> : null}
              </TouchableOpacity>
              <View style={s.cardActions}>
                <TouchableOpacity style={s.actBtn} onPress={() => handlePdf(item)} disabled={busy}>
                  <Text style={s.actIcon}>📄</Text>
                  <Text style={s.actLbl}>PDF</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.actBtn} onPress={() => handleEmail(item)} disabled={busy}>
                  <Text style={s.actIcon}>✉️</Text>
                  <Text style={s.actLbl}>{t.actionMail}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[s.actBtn, s.actBtnDel]} onPress={() => handleDelete(item)}>
                  <Text style={s.actIcon}>🗑</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  // ── List ──
  searchBar: {
    backgroundColor: '#fff', paddingHorizontal: 14, paddingVertical: 8,
    borderBottomWidth: 1, borderBottomColor: '#e0e0e0',
  },
  searchInput: {
    backgroundColor: '#f0f4f8', borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 8, fontSize: 14,
  },
  busyBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#e3f2fd', paddingHorizontal: 14, paddingVertical: 6,
  },
  busyTxt: { fontSize: 13, color: '#1565C0' },
  list: { flex: 1, backgroundColor: '#f0f4f8' },
  listContent: { padding: 14 },
  card: {
    backgroundColor: '#fff', borderRadius: 12, marginBottom: 10,
    flexDirection: 'row', alignItems: 'stretch',
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 5, elevation: 2,
    overflow: 'hidden',
  },
  cardBody: { flex: 1, padding: 14 },
  cardDate: { fontSize: 12, color: '#888', marginBottom: 2 },
  cardName: { fontSize: 16, fontWeight: '700', color: '#1a1a1a' },
  cardSub: { fontSize: 12, color: '#666', marginTop: 2 },
  cardKm: { fontSize: 12, color: '#1565C0', fontWeight: '600', marginTop: 4 },
  cardActions: {
    flexDirection: 'column', justifyContent: 'space-evenly', alignItems: 'center',
    backgroundColor: '#f8f9ff', borderLeftWidth: 1, borderLeftColor: '#e8eaf6',
    width: 56,
  },
  actBtn: { alignItems: 'center', justifyContent: 'center', paddingVertical: 6, width: '100%' },
  actBtnDel: { borderTopWidth: 1, borderTopColor: '#e8eaf6' },
  actIcon: { fontSize: 18 },
  actLbl: { fontSize: 9, color: '#888', fontWeight: '600', marginTop: 1 },
  empty: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    backgroundColor: '#f0f4f8', padding: 30,
  },
  emptyIcon: { fontSize: 60, marginBottom: 16 },
  emptyTxt: { fontSize: 18, fontWeight: '600', color: '#333', textAlign: 'center' },
  emptyHint: { fontSize: 13, color: '#888', textAlign: 'center', marginTop: 8 },

  // ── Detail ──
  detailHeader: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', paddingHorizontal: 14, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: '#e0e0e0', gap: 10,
  },
  detailMeta: { flex: 1 },
  detailDate: { fontSize: 11, color: '#888' },
  detailName: { fontSize: 15, fontWeight: '700', color: '#1a1a1a' },
  detailActions: { flexDirection: 'row', gap: 4 },
  detailActBtn: { padding: 6, borderRadius: 8 },
  detailActBtnActive: { backgroundColor: '#e3f2fd' },
  detailActIcon: { fontSize: 20 },
  detailContent: { padding: 14, paddingBottom: 40 },
  detailEmpty: { fontSize: 14, color: '#999', textAlign: 'center', paddingVertical: 40 },
  doneEditBtn: {
    backgroundColor: '#e8f5e9', borderRadius: 8,
    paddingVertical: 10, alignItems: 'center', marginBottom: 8,
  },
  doneEditTxt: { color: '#2e7d32', fontWeight: '700', fontSize: 14 },
});
