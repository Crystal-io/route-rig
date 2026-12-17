import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, ScrollView, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { DagstaatForm, TripRow } from '../types';
import { getAllDagstaten, joinDagstaten, saveDagstaat } from '../storage/db';
import { saveDraft, loadDraft, clearDraft } from '../storage/draft';
import { getProfile } from '../storage/profile';
import { useLang } from '../i18n/LanguageContext';
import TripRowCard from '../components/TripRowCard';
import EventSummaryCard from '../components/EventSummaryCard';
import NewEventForm from '../components/NewEventForm';
import { computeDayState, findPreviousKm } from '../utils/dayState';
import { extractKmFromRows, hasEvents, joinKentekens, mergeDagstaten, toDateStr } from '../utils/dayForm';

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function todayStr() {
  return toDateStr(new Date());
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

function emptyRow(): TripRow {
  return {
    id: uid(),
    plaatsnaam: '',
    kmStand: '',
    aankomsttijd: '',
    vertrektijd: '',
    dagTotaal: '',
    genotenPauze: '',
    correctieCao: '',
    containerNr: '',
    ritNr: '',
    werkzaamheden: '',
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

/**
 * The dagstaat the driver is working on: always today's. A day that was saved before is
 * continued — a day never gets a second dagstaat. An older, still-open day is not resumed
 * here even if it has no "stop" yet — it stays reachable only from History.
 */
async function loadCurrentForm(skipDraft?: boolean) {
  // Read the saved days first: that also merges old duplicates and updates the draft
  const saved = await getAllDagstaten().catch(() => [] as DagstaatForm[]);
  if (skipDraft) await clearDraft();
  const draft = skipDraft ? null : await loadDraft();
  const blank = await buildEmptyForm();
  const draftIsToday = !!draft && draft.datum === blank.datum;

  let form = draftIsToday ? draft : blank;
  let changed = false; // differs from what is in storage
  const same = saved.find(d => d.id === form.id);
  const today = saved.find(d => d.datum === blank.datum);
  if (same) {
    if (same.updatedAt > form.updatedAt) form = same; // edited in the history since
  } else if (today) {
    form = draftIsToday ? mergeDagstaten(today, form) : today;
    changed = draftIsToday;
  }

  // Name or license plate entered in the settings after today's dagstaat was started
  const naam = blank.naam || form.naam;
  const kenteken = hasEvents(form) ? joinKentekens(form.kenteken, blank.kenteken) : blank.kenteken;
  if (naam !== form.naam || kenteken !== form.kenteken) {
    form = { ...form, naam, kenteken, updatedAt: new Date().toISOString() };
    changed = true;
  }
  return { form, changed, restored: draftIsToday };
}

// The "draft restored" message is for a fresh start of the app, not for every visit to the tab
let restoredShown = false;

interface Props {
  initialForm?: DagstaatForm;
  onSaved?: () => void;
  /** Leave the draft and open today */
  skipDraft?: boolean;
  fromHistory?: boolean;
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

export default function FormScreen({ initialForm, onSaved, skipDraft, fromHistory }: Props) {
  const { t } = useLang();
  const [form, setForm] = useState<DagstaatForm | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [addingExtra, setAddingExtra] = useState(false);

  const opened = useRef<DagstaatForm | null>(null);  // as it is in storage, nothing to save yet
  const unsaved = useRef<DagstaatForm | null>(null); // latest edit that is not in storage yet

  useEffect(() => {
    let active = true;
    async function init() {
      if (initialForm) { opened.current = initialForm; setForm(initialForm); return; }
      const current = await loadCurrentForm(skipDraft);
      if (!active) return;
      if (current.restored && !restoredShown) Alert.alert(t.draftRestored, t.draftRestoredMsg);
      restoredShown = true;
      opened.current = current.changed ? null : current.form;
      setForm(current.form);
    }
    init();
    return () => { active = false; };
  }, []);

  function persist() {
    const f = unsaved.current;
    if (!f) return;
    unsaved.current = null;
    if (!fromHistory) saveDraft(f);
    // Auto-save to history once at least one event is committed
    if (hasEvents(f)) saveDagstaat(f).then(() => onSaved?.());
  }

  useEffect(() => {
    if (!form || form === opened.current) return;
    unsaved.current = form;
    const timer = setTimeout(persist, 1500);
    return () => clearTimeout(timer);
  }, [form]); // eslint-disable-line react-hooks/exhaustive-deps

  // Leaving the screen within those 1.5 seconds must not lose the last edit
  useEffect(() => persist, []); // eslint-disable-line react-hooks/exhaustive-deps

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

  async function changeDate(date: Date) {
    if (!form) return;
    const datum = toDateStr(date);
    if (datum === form.datum) return; // also when the picker was cancelled
    const moved = { ...form, datum, weekNr: isoWeekNr(date), updatedAt: new Date().toISOString() };
    const saved = await getAllDagstaten().catch(() => [] as DagstaatForm[]);
    const day = saved.find(d => d.datum === datum && d.id !== form.id);
    if (!day) { setForm(moved); return; }

    // That day already has a dagstaat → continue in it
    const join = async () => {
      unsaved.current = null; // part of the merged day from here on
      try { setForm(await joinDagstaten(day, moved)); }
      catch (e: any) { unsaved.current = form; Alert.alert(t.alertError, e.message); }
    };
    if (!hasEvents(form)) { join(); return; }
    Alert.alert(t.mergeDayTitle, t.mergeDayMsg(datum.split('-').reverse().join('-')), [
      { text: t.alertDiscardCancel, style: 'cancel' },
      { text: t.mergeDayOk, onPress: join },
    ]);
  }

  function addEventRow(row: TripRow) {
    if (!form) return;
    const rows = [...form.rows, row];
    const { begin, eind } = extractKmFromRows(rows);
    setForm(f => f ? { ...f, rows, beginstandKm: begin, eindstandKm: eind, updatedAt: new Date().toISOString() } : f);
    // After saving a new event, scroll to top (the event becomes "last action")
    setEditingRowId(null);
    setAddingExtra(false);
  }

  function deleteRow(index: number) {
    if (!form || form.rows.length <= 1) return;
    const rows = form.rows.filter((_, i) => i !== index);
    const { begin, eind } = extractKmFromRows(rows);
    setForm(f => f ? { ...f, rows, beginstandKm: begin, eindstandKm: eind, updatedAt: new Date().toISOString() } : f);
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
                if (date) changeDate(date);
              }}
            />
          )}
          {/* ── Trips view ─────────────────────────────────────────────────── */}
          {(() => {
            const dayState = computeDayState(form.rows);
            const savedRows = form.rows.filter(r => r.werkzaamheden);

            /* ── HISTORY MODE: all events ascending, each tappable to edit ── */
            if (fromHistory) {
              const sorted = [...savedRows].sort((a, b) => {
                const ta = a.aankomsttijd || a.vertrektijd || '';
                const tb = b.aankomsttijd || b.vertrektijd || '';
                return ta.localeCompare(tb);
              });
              return (
                <>
                  {sorted.length === 0 && (
                    <Text style={s.historyEmpty}>{t.historyDetailNoEvents}</Text>
                  )}
                  {sorted.map((row, sortIdx) => {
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
                          <Text style={s.doneEditTxt}>{t.formDoneEditing}</Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <EventSummaryCard
                        key={row.id}
                        row={row}
                        isLast={sortIdx === sorted.length - 1}
                        onEdit={() => setEditingRowId(row.id)}
                      />
                    );
                  })}
                </>
              );
            }

            /* ── NORMAL MODE: focused log (last action + new form + history) ── */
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
                        <Text style={s.doneEditTxt}>{t.formDoneEditing}</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View style={s.lastActionWrap}>
                      <Text style={s.lastActionLabel}>{t.formLastAction}</Text>
                      <EventSummaryCard
                        row={lastRow}
                        isLast
                        onEdit={() => setEditingRowId(lastRow.id)}
                      />
                    </View>
                  )
                )}

                {/* New event form — always shown unless day is done */}
                {dayState.phase !== 'done' || addingExtra ? (
                  <NewEventForm
                    // Fresh draft after every saved event, even when the phase stays the same
                    // (e.g. two unloads in a row) — otherwise the row id would be reused
                    key={lastRow?.id ?? 'first'}
                    dayState={dayState}
                    previousKm={findPreviousKm(form.rows, form.rows.length)}
                    onSave={addEventRow}
                  />
                ) : (
                  <View style={s.dayDoneBanner}>
                    <Text style={s.dayDoneTxt}>{t.formDayDone}</Text>
                    <TouchableOpacity onPress={() => setAddingExtra(true)} style={s.customAddBtn}>
                      <Text style={s.customAddTxt}>{t.formAddExtra}</Text>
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
  historyEmpty: { fontSize: 14, color: '#999', textAlign: 'center', paddingVertical: 20 },
  dayDoneBanner: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: '#e8f5e9', borderRadius: 10, padding: 12, marginBottom: 4,
  },
  dayDoneTxt: { color: '#2e7d32', fontWeight: '700', fontSize: 14 },
  customAddBtn: { borderWidth: 1, borderColor: '#2e7d32', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  customAddTxt: { color: '#2e7d32', fontSize: 13, fontWeight: '600' },
});
