import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { TripRow } from '../types';
import { useLang } from '../i18n/LanguageContext';
import TimePicker from './TimePicker';
import LocationInput from './LocationInput';
import OdometerInput from './OdometerInput';
import BreakPicker from './BreakPicker';
import WerkzaamhedenPicker from './WerkzaamhedenPicker';

// ─── ISO 6346 container number validation ────────────────────────────────────
// Format: OOOO NNNNNN C  (owner 3 letters + category 1 letter + 6 digits + 1 check)
// Categories: U (freight), J (equipment), Z (trailer/chassis)
const LETTER_VAL: Record<string, number> = {
  A: 10, B: 12, C: 13, D: 14, E: 15, F: 16, G: 17, H: 18, I: 19,
  J: 20, K: 21, L: 23, M: 24, N: 25, O: 26, P: 27, Q: 28, R: 29,
  S: 30, T: 31, U: 32, V: 34, W: 35, X: 36, Y: 37, Z: 38,
};

function iso6346CheckDigit(s11: string): number {
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const c = s11[i];
    const val = c >= '0' && c <= '9' ? parseInt(c, 10) : (LETTER_VAL[c] ?? 0);
    sum += val * Math.pow(2, i);
  }
  const rem = sum % 11;
  return rem === 10 ? 0 : rem;
}

function validateContainerNr(raw: string): string | null {
  if (!raw) return null;
  const s = raw.toUpperCase().replace(/[\s-]/g, '');
  if (s.length !== 11) return 'Must be 11 chars (e.g. MSNU8895448)';
  if (!/^[A-Z]{3}[UJZ]\d{6}\d$/.test(s)) return 'Format: 3 letters + U/J/Z + 6 digits + check digit';
  const expected = iso6346CheckDigit(s);
  if (parseInt(s[10], 10) !== expected) return `Check digit should be ${expected}`;
  return null;
}

// ─── Time helpers ────────────────────────────────────────────────────────────
function timeToMin(t: string): number | null {
  if (!t) return null;
  const [h, m] = t.split(':').map(Number);
  if (isNaN(h) || isNaN(m)) return null;
  return h * 60 + m;
}

function minToHHMM(min: number): string {
  if (min < 0) return '';
  return String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0');
}

function calcDagTotaal(aankomst: string, vertrek: string, pauseMin: string): string {
  const a = timeToMin(aankomst);
  const v = timeToMin(vertrek);
  if (a === null || v === null) return '';
  const pause = parseInt(pauseMin, 10) || 0;
  let diff = v - a;
  if (diff < 0) diff += 24 * 60; // overnight
  const result = diff - pause;
  return result >= 0 ? minToHHMM(result) : '';
}

// ─── Component ───────────────────────────────────────────────────────────────
interface Props {
  row: TripRow;
  index: number;
  previousKm?: string;
  onChange: (row: TripRow) => void;
  onDelete: () => void;
  canDelete: boolean;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

export default function TripRowCard({ row, index, previousKm, onChange, onDelete, canDelete }: Props) {
  const { t } = useLang();
  const containerError = validateContainerNr(row.containerNr);

  function set<K extends keyof TripRow>(key: K, val: TripRow[K]) {
    const updated = { ...row, [key]: val };
    // Recalculate dagTotaal when times or pause change
    if (key === 'aankomsttijd' || key === 'vertrektijd' || key === 'genotenPauze') {
      const aankomst = key === 'aankomsttijd' ? (val as string) : updated.aankomsttijd;
      const vertrek = key === 'vertrektijd' ? (val as string) : updated.vertrektijd;
      const pause = key === 'genotenPauze' ? (val as string) : updated.genotenPauze;
      updated.dagTotaal = calcDagTotaal(aankomst, vertrek, pause);
    }
    onChange(updated);
  }

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{t.ritLabel} {index + 1}</Text>
        {canDelete && (
          <TouchableOpacity onPress={onDelete} style={styles.deleteBtn}>
            <Text style={styles.deleteTxt}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Location + Odometer — equal width, align top */}
      <View style={[styles.row2, { alignItems: 'flex-start' }]}>
        <View style={styles.flex1}>
          <Field label={t.fieldPlaatsnaam}>
            <LocationInput value={row.plaatsnaam} onChange={v => set('plaatsnaam', v)} />
          </Field>
        </View>
        <View style={styles.flex1}>
          <Field label={t.fieldKmStand}>
            <OdometerInput value={row.kmStand} onChange={v => set('kmStand', v)} previousValue={previousKm} />
          </Field>
        </View>
      </View>

      {/* Arrival + Departure */}
      <View style={styles.row2}>
        <View style={styles.flex1}>
          <Field label={t.fieldAankomst}>
            <TimePicker value={row.aankomsttijd} onChange={v => set('aankomsttijd', v)} />
          </Field>
        </View>
        <View style={styles.flex1}>
          <Field label={t.fieldVertrek}>
            <TimePicker value={row.vertrektijd} onChange={v => set('vertrektijd', v)} />
          </Field>
        </View>
      </View>

      {/* Container + Trip No */}
      <View style={styles.row2}>
        <View style={styles.flex1}>
          <Field label={t.fieldContainerNr}>
            <TextInput
              value={row.containerNr}
              onChangeText={v => set('containerNr', v.toUpperCase())}
              placeholder="MSNU8895448"
              style={[styles.input, containerError ? styles.inputErr : null]}
              autoCapitalize="characters"
              autoCorrect={false}
            />
            {containerError ? <Text style={styles.errTxt}>{containerError}</Text> : null}
          </Field>
        </View>
        <View style={styles.flex1}>
          <Field label={t.fieldRitNr}>
            <TextInput
              value={row.ritNr}
              onChangeText={v => set('ritNr', v.replace(/\D/g, ''))}
              placeholder="613652012"
              keyboardType="numeric"
              style={styles.input}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </Field>
        </View>
      </View>

      {/* Break + Day Total (read-only) */}
      <View style={styles.row2}>
        <View style={styles.flex1}>
          <Field label={t.fieldPauze}>
            <BreakPicker value={row.genotenPauze} onChange={v => set('genotenPauze', v)} />
          </Field>
        </View>
        <View style={styles.flex1}>
          <Field label={t.fieldDagTotaal}>
            <View style={styles.readonlyBox}>
              <Text style={styles.readonlyTxt}>{row.dagTotaal || '—'}</Text>
              <Text style={styles.readonlyHint}>auto</Text>
            </View>
          </Field>
        </View>
      </View>

      {/* Activity */}
      <Field label={t.fieldWerkzaamheden}>
        <WerkzaamhedenPicker value={row.werkzaamheden} onChange={v => set('werkzaamheden', v)} />
      </Field>

      {/* CAO correction */}
      <Field label={t.fieldCorrectie}>
        <TextInput
          value={row.correctieCao}
          onChangeText={v => set('correctieCao', v)}
          style={styles.input}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </Field>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff', borderRadius: 10, padding: 12, marginBottom: 10,
    shadowColor: '#000', shadowOpacity: 0.07, shadowRadius: 4, elevation: 2,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#1565C0' },
  deleteBtn: {
    backgroundColor: '#ffebee', borderRadius: 14,
    width: 28, height: 28, justifyContent: 'center', alignItems: 'center',
  },
  deleteTxt: { color: '#c62828', fontSize: 13, fontWeight: '700' },
  row2: { flexDirection: 'row', gap: 8 },
  flex1: { flex: 1 },
  field: { marginBottom: 8 },
  label: { fontSize: 10, color: '#666', marginBottom: 3, fontWeight: '600', textTransform: 'uppercase' },
  input: {
    borderWidth: 1, borderColor: '#ccc', borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 6, fontSize: 14, backgroundColor: '#fff',
  },
  inputErr: { borderColor: '#e53935' },
  errTxt: { fontSize: 10, color: '#e53935', marginTop: 2 },
  readonlyBox: {
    borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 8, backgroundColor: '#f5f5f5',
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 36,
  },
  readonlyTxt: { fontSize: 15, fontWeight: '700', color: '#1565C0' },
  readonlyHint: { fontSize: 10, color: '#aaa', fontStyle: 'italic' },
});
