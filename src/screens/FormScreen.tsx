import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, ScrollView, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as MailComposer from 'expo-mail-composer';
import * as FileSystem from 'expo-file-system';
import { DagstaatForm, TripRow } from '../types';
import { saveDagstaat } from '../storage/db';
import { saveDraft, loadDraft, clearDraft } from '../storage/draft';
import { getProfile } from '../storage/profile';
import { buildPdfHtml } from '../pdf/template';
import { useLang } from '../i18n/LanguageContext';
import TripRowCard from '../components/TripRowCard';
import EventSummaryCard from '../components/EventSummaryCard';
import NewEventForm from '../components/NewEventForm';
import { computeDayState, findPreviousKm, ACTIVITY_META } from '../utils/dayState';

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function isoWeekNr(d: Date): string {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return String(Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7));
}

function parseDatum(datum: string): Date {
  const d = datum ? new Date(datum + 'T00:00:00') : new Date();
  return isNaN(d.getTime()) ? new Date() : d;
}

function emptyRow(activity?: string, plaatsnaam?: string, containerNr?: string): TripRow {
  return {
    id: uid(),
    plaatsnaam: plaatsnaam ?? '',
    kmStand: '',
    aankomsttijd: '',
    vertrektijd: '',
    dagTotaal: '',
    genotenPauze: '',
    correctieCao: '',
    containerNr: containerNr ?? '',
    ritNr: '',
    werkzaamheden: activity ?? '',
  };
}

async function buildEmptyForm(): Promise<DagstaatForm> {
  const profile = await getProfile();
  const now = new Date().toISOString();
  const today = new Date();
  return {
    id: uid(),
    datum: todayStr(),
    kenteken: profile.kenteken,
    weekNr: isoWeekNr(today),
    naam: profile.naam,
    onJaNee: false,
    dagtotaalMaut: '',
    rows: [emptyRow()],
    beginstandKm: '',
    eindstandKm: '',
    aantalLitersDiesel: '',
    aantalLitersAdBleu: '',
    aantalLitersMotorOlie: '',
    opmerkingen: '',
    overigeOpmerkingen: '',
    createdAt: now,
    updatedAt: now,
  };
}

/** Extract first/last valid km from rows for auto-fill */
function extractKmFromRows(rows: TripRow[]): { begin: string; eind: string } {
  const valid = rows.filter(r => r.kmStand.trim() !== '');
  if (valid.length === 0) return { begin: '', eind: '' };
  return { begin: valid[0].kmStand, eind: valid[valid.length - 1].kmStand };
}

async function deletePdf(uri: string) {
  try { await FileSystem.deleteAsync(uri, { idempotent: true }); } catch {}
}

interface Props {
  initialForm?: DagstaatForm;
  onSaved?: () => void;
  skipDraft?: boolean;
}

function LabeledInput({ label, value, onChange, placeholder, numeric, multiline, capitalize }: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; numeric?: boolean; multiline?: boolean;
  capitalize?: 'none' | 'sentences' | 'words' | 'characters';
}) {
  return (
    <View style={s.field}>
      <Text style={s.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        keyboardType={numeric ? 'numeric' : 'default'}
        multiline={multiline}
        numberOfLines={multiline ? 3 : 1}
        autoCapitalize={capitalize ?? 'sentences'}
        autoCorrect={false}
        style={[s.input, multiline && s.inputMulti]}
      />
    </View>
  );
}

export default function FormScreen({ initialForm, onSaved, skipDraft }: Props) {
  const { t } = useLang();
  const [form, setForm] = useState<DagstaatForm | null>(null);
  const [busy, setBusy] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  const draftPaused = useRef(false);
  const draftTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    async function init() {
      if (initialForm) { draftPaused.current = true; setForm(initialForm); return; }
      if (skipDraft) {
        await clearDraft();
        const f = await buildEmptyForm();
        draftPaused.current = false; setForm(f); return;
      }
      const draft = await loadDraft();
      if (draft) {
        Alert.alert(t.draftRestored, t.draftRestoredMsg);
        draftPaused.current = false; setForm(draft);
      } else {
        const f = await buildEmptyForm();
        draftPaused.current = false; setForm(f);
      }
    }
    init();
  }, []);

  useEffect(() => {
    if (!form || draftPaused.current) return;
    if (draftTimer.current) clearTimeout(draftTimer.current);
    draftTimer.current = setTimeout(() => {
      if (!draftPaused.current) saveDraft(form);
    }, 1500);
    return () => { if (draftTimer.current) clearTimeout(draftTimer.current); };
  }, [form]);

  function set<K extends keyof DagstaatForm>(key: K, val: DagstaatForm[K]) {
    setForm(f => f ? { ...f, [key]: val, updatedAt: new Date().toISOString() } : f);
  }

  function updateRow(index: number, row: TripRow) {
    if (!form) return;
    const rows = [...form.rows];
    rows[index] = row;
    // Auto-sync daily begin/end KM from rows
    const { begin, eind } = extractKmFromRows(rows);
    setForm(f => f ? {
      ...f, rows,
      beginstandKm: begin,
      eindstandKm: eind,
      updatedAt: new Date().toISOString(),
    } : f);
  }

  function addEvent(activity?: string) {
    if (!form) return;
    const dayState = computeDayState(form.rows);
    const lastRow = form.rows[form.rows.length - 1];
    const presetLocation =
      activity && ['couple', 'pick up'].includes(activity) && lastRow?.plaatsnaam
        ? lastRow.plaatsnaam
        : undefined;
    const presetContainer =
      activity === 'drop off' ? dayState.activeContainerNr : undefined;
    set('rows', [...form.rows, emptyRow(activity, presetLocation, presetContainer)]);
  }

  function addEventRow(row: TripRow) {
    if (!form) return;
    const rows = [...form.rows, row];
    const { begin, eind } = extractKmFromRows(rows);
    setForm(f => f ? { ...f, rows, beginstandKm: begin, eindstandKm: eind, updatedAt: new Date().toISOString() } : f);
    // After saving a new event, scroll to top (the event becomes "last action")
    setEditingRowId(null);
  }

  function deleteRow(index: number) {
    if (!form || form.rows.length <= 1) return;
    const rows = form.rows.filter((_, i) => i !== index);
    const { begin, eind } = extractKmFromRows(rows);
    setForm(f => f ? { ...f, rows, beginstandKm: begin, eindstandKm: eind, updatedAt: new Date().toISOString() } : f);
  }

  async function handleSave() {
    if (!form) return;
    if (!form.naam.trim()) { Alert.alert(t.alertRequired, t.alertRequiredMsg); return; }
    draftPaused.current = true;
    if (draftTimer.current) clearTimeout(draftTimer.current);
    await saveDagstaat(form);
    await clearDraft();
    Alert.alert(t.alertSaved, t.alertSavedMsg);
    onSaved?.();
  }

  async function generatePdf(): Promise<string> {
    if (!form) throw new Error('No form');
    const html = buildPdfHtml(form);
    const { uri } = await Print.printToFileAsync({ html });
    return uri;
  }

  function validateForExport(): boolean {
    if (!form) return false;
    if (!form.naam.trim()) { Alert.alert(t.alertRequired, t.alertRequiredMsg); return false; }
    return true;
  }

  async function handlePdf() {
    if (!validateForExport()) return;
    setBusy(true); let uri = '';
    try {
      uri = await generatePdf();
      await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: t.pdfDialogTitle });
    } catch (e: any) { Alert.alert(t.alertError, e.message); }
    finally { setBusy(false); if (uri) deletePdf(uri); }
  }

  async function handleEmail() {
    if (!form || !validateForExport()) return;
    const avail = await MailComposer.isAvailableAsync();
    if (!avail) { Alert.alert(t.alertEmailUnavail, t.alertEmailUnavailMsg); return; }
    setBusy(true); let uri = '';
    try {
      uri = await generatePdf();
      const dateLabel = form.datum || todayStr();
      const profile = await getProfile();
      await MailComposer.composeAsync({
        recipients: profile.emailTo ? [profile.emailTo] : [],
        subject: `${t.emailSubject} ${form.naam} - ${dateLabel}`,
        body: t.emailBody(form.naam, dateLabel),
        attachments: [uri],
      });
    } catch (e: any) { Alert.alert(t.alertError, e.message); }
    finally { setBusy(false); if (uri) setTimeout(() => deletePdf(uri), 10000); }
  }

  if (!form) {
    return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}><ActivityIndicator color="#1565C0" /></View>;
  }

  const { begin: autoBegin, eind: autoEind } = extractKmFromRows(form.rows);
  const totaalKm = (() => {
    const b = parseFloat(autoBegin) || 0;
    const e = parseFloat(autoEind) || 0;
    return e > b ? (e - b).toString() : '—';
  })();

  const datumDate = parseDatum(form.datum);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={80}>
      <ScrollView style={s.scroll} contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">

        {/* ── Trips ── */}
        <View style={s.section}>
          <View style={s.tripsHeader}>
            <Text style={s.sectionTitle}>{t.sectionTrips}</Text>
            <TouchableOpacity style={s.dateBtn} onPress={() => setShowDatePicker(true)}>
              <Text style={s.dateBtnTxt}>{form.datum || 'YYYY-MM-DD'}</Text>
              <Text style={s.dateIcon}>📅</Text>
            </TouchableOpacity>
          </View>
          {showDatePicker && (
            <DateTimePicker
              value={datumDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(_, date) => {
                setShowDatePicker(false);
                if (date) { set('datum', date.toISOString().slice(0, 10)); set('weekNr', isoWeekNr(date)); }
              }}
            />
          )}
          {/* ── Focused log view ───────────────────────────────────────────── */}
          {(() => {
            const dayState = computeDayState(form.rows);
            const savedRows = form.rows.filter(r => r.werkzaamheden); // only committed rows
            const lastRow = savedRows[savedRows.length - 1];
            const historyRows = savedRows.slice(0, -1);

            return (
              <>
                {/* Last action card (read-only or in edit mode) */}
                {lastRow && (
                  editingRowId === lastRow.id ? (
                    <View>
                      <TripRowCard
                        row={lastRow}
                        index={form.rows.indexOf(lastRow)}
                        previousKm={findPreviousKm(form.rows, form.rows.indexOf(lastRow))}
                        suggestedActivities={[]}
                        onChange={r => { updateRow(form.rows.indexOf(lastRow), r); }}
                        onDelete={() => { deleteRow(form.rows.indexOf(lastRow)); setEditingRowId(null); }}
                        canDelete={savedRows.length > 1}
                      />
                      <TouchableOpacity
                        style={s.doneEditBtn}
                        onPress={() => setEditingRowId(null)}
                      >
                        <Text style={s.doneEditTxt}>✓ Klaar met bewerken</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View style={s.lastActionWrap}>
                      <Text style={s.lastActionLabel}>Laatste actie</Text>
                      <EventSummaryCard
                        row={lastRow}
                        isLast
                        onEdit={() => setEditingRowId(lastRow.id)}
                      />
                    </View>
                  )
                )}

                {/* New event form — always shown unless day is done */}
                {dayState.phase !== 'done' ? (
                  <NewEventForm
                    dayState={dayState}
                    previousKm={findPreviousKm(form.rows, form.rows.length)}
                    onSave={addEventRow}
                  />
                ) : (
                  <View style={s.dayDoneBanner}>
                    <Text style={s.dayDoneTxt}>Dag voltooid ✓</Text>
                    <TouchableOpacity onPress={() => addEvent()} style={s.customAddBtn}>
                      <Text style={s.customAddTxt}>+ Extra rij</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {/* History (collapsible) */}
                {historyRows.length > 0 && (
                  <TouchableOpacity
                    style={s.historyToggle}
                    onPress={() => setShowHistory(h => !h)}
                  >
                    <Text style={s.historyToggleTxt}>
                      {showHistory ? '▲' : '▼'} Geschiedenis ({historyRows.length})
                    </Text>
                  </TouchableOpacity>
                )}
                {showHistory && historyRows.map(row => {
                  const idx = form.rows.indexOf(row);
                  return editingRowId === row.id ? (
                    <View key={row.id}>
                      <TripRowCard
                        row={row}
                        index={idx}
                        previousKm={findPreviousKm(form.rows, idx)}
                        suggestedActivities={[]}
                        onChange={r => updateRow(idx, r)}
                        onDelete={() => { deleteRow(idx); setEditingRowId(null); }}
                        canDelete={savedRows.length > 1}
                      />
                      <TouchableOpacity style={s.doneEditBtn} onPress={() => setEditingRowId(null)}>
                        <Text style={s.doneEditTxt}>✓ Klaar met bewerken</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <EventSummaryCard
                      key={row.id}
                      row={row}
                      onEdit={() => setEditingRowId(row.id)}
                    />
                  );
                })}
              </>
            );
          })()}
        </View>

        {/* ── Mileage (auto) ── */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>{t.sectionKm}</Text>
            <Text style={s.sectionHint}>km: auto from trips</Text>
          </View>

          <View style={s.row2}>
            <View style={s.flex1}>
              <View style={s.field}>
                <Text style={s.fieldLabel}>{t.fieldBeginKm}</Text>
                <View style={s.readonlyField}>
                  <Text style={s.readonlyTxt}>{autoBegin || '—'}</Text>
                </View>
              </View>
            </View>
            <View style={s.flex1}>
              <View style={s.field}>
                <Text style={s.fieldLabel}>{t.fieldEindKm}</Text>
                <View style={s.readonlyField}>
                  <Text style={s.readonlyTxt}>{autoEind || '—'}</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={s.totaalRow}>
            <Text style={s.totaalLabel}>{t.fieldTotaalKm} </Text>
            <Text style={s.totaalValue}>{totaalKm} km</Text>
          </View>

          <View style={s.row3}>
            <View style={s.flex1}>
              <LabeledInput label={t.fieldDiesel} value={form.aantalLitersDiesel} onChange={v => set('aantalLitersDiesel', v)} numeric capitalize="none" />
            </View>
            <View style={s.flex1}>
              <LabeledInput label={t.fieldAdBleu} value={form.aantalLitersAdBleu} onChange={v => set('aantalLitersAdBleu', v)} numeric capitalize="none" />
            </View>
            <View style={s.flex1}>
              <LabeledInput label={t.fieldOlie} value={form.aantalLitersMotorOlie} onChange={v => set('aantalLitersMotorOlie', v)} numeric capitalize="none" />
            </View>
          </View>
        </View>

        {/* ── Remarks ── */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>{t.sectionRemarks}</Text>
          <LabeledInput label={t.fieldOpmerkingen} value={form.opmerkingen} onChange={v => set('opmerkingen', v)} multiline />
          <LabeledInput label={t.fieldOverige} value={form.overigeOpmerkingen} onChange={v => set('overigeOpmerkingen', v)} multiline />
        </View>

        <View style={s.actions}>
          {busy && <ActivityIndicator style={{ marginBottom: 10 }} color="#1565C0" />}
          <TouchableOpacity style={s.btnSave} onPress={handleSave} disabled={busy}>
            <Text style={s.btnTxt}>{t.btnSave}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.btnPdf} onPress={handlePdf} disabled={busy}>
            <Text style={s.btnTxt}>{t.btnPdf}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.btnEmail} onPress={handleEmail} disabled={busy}>
            <Text style={s.btnTxt}>{t.btnEmail}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: '#f0f4f8' },
  container: { padding: 14, paddingBottom: 40 },
  section: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14,
    marginBottom: 14, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 5, elevation: 2,
  },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  tripsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#1565C0' },
  sectionHint: { fontSize: 11, color: '#90a4ae', fontStyle: 'italic' },
  field: { marginBottom: 10 },
  fieldLabel: { fontSize: 11, color: '#555', fontWeight: '600', marginBottom: 4, textTransform: 'uppercase' },
  input: {
    borderWidth: 1, borderColor: '#ddd', borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 8, fontSize: 15, backgroundColor: '#fafafa',
  },
  inputMulti: { height: 70, textAlignVertical: 'top' },
  // read-only display fields
  readonlyField: {
    borderWidth: 1, borderColor: '#e8e8e8', borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 9, backgroundColor: '#f7f7f7',
  },
  readonlyTxt: { fontSize: 15, color: '#444', fontWeight: '500' },
  infoRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
  },
  infoLabel: { fontSize: 12, color: '#777', fontWeight: '600', textTransform: 'uppercase' },
  infoValue: { fontSize: 15, color: '#222', fontWeight: '500' },
  settingsHint: { fontSize: 11, color: '#90a4ae', marginTop: 4, marginBottom: 2, fontStyle: 'italic' },
  dateBtn: {
    borderWidth: 1, borderColor: '#ddd', borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 6, backgroundColor: '#fafafa',
    flexDirection: 'row', alignItems: 'center', gap: 6,
  },
  dateBtnTxt: { fontSize: 15, color: '#333' },
  dateIcon: { fontSize: 16 },
  row2: { flexDirection: 'row', gap: 10 },
  row3: { flexDirection: 'row', gap: 6 },
  flex1: { flex: 1 },
  switchRow: { alignItems: 'center', flexDirection: 'row', gap: 8, paddingTop: 20 },
  switchLabel: { fontSize: 15, color: '#333' },
  totaalRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#e3f2fd', borderRadius: 8, padding: 10, marginBottom: 10,
  },
  totaalLabel: { fontSize: 13, color: '#1565C0', fontWeight: '600' },
  totaalValue: { fontSize: 16, color: '#0d47a1', fontWeight: '700' },
  // Log view
  lastActionWrap: { marginBottom: 10 },
  lastActionLabel: { fontSize: 10, color: '#90a4ae', fontWeight: '600', textTransform: 'uppercase', marginBottom: 4 },
  doneEditBtn: {
    backgroundColor: '#1565C0', borderRadius: 8, padding: 10, alignItems: 'center', marginBottom: 8,
  },
  doneEditTxt: { color: '#fff', fontWeight: '700', fontSize: 14 },
  historyToggle: {
    paddingVertical: 10, alignItems: 'center',
    borderTopWidth: 1, borderTopColor: '#e0e0e0', marginTop: 4,
  },
  historyToggleTxt: { fontSize: 13, color: '#1565C0', fontWeight: '600' },
  dayDoneBanner: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: '#e8f5e9', borderRadius: 10, padding: 12, marginBottom: 4,
  },
  dayDoneTxt: { color: '#2e7d32', fontWeight: '700', fontSize: 14 },
  customAddBtn: { borderWidth: 1, borderColor: '#2e7d32', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  customAddTxt: { color: '#2e7d32', fontSize: 13, fontWeight: '600' },
  actions: { gap: 10 },
  btnSave: { backgroundColor: '#2e7d32', borderRadius: 10, padding: 14, alignItems: 'center' },
  btnPdf: { backgroundColor: '#1565C0', borderRadius: 10, padding: 14, alignItems: 'center' },
  btnEmail: { backgroundColor: '#6a1b9a', borderRadius: 10, padding: 14, alignItems: 'center' },
  btnTxt: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
