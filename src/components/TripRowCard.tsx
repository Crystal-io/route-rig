import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { TripRow } from '../types';
import { useLang } from '../i18n/LanguageContext';
import TimePicker from './TimePicker';
import LocationInput from './LocationInput';
import OdometerInput from './OdometerInput';
import BreakPicker from './BreakPicker';
import { getFieldVisibility, ACTIVITY_META } from '../utils/dayState';

// Container number: 4 letters + 7 digits
function validateContainerNr(raw: string): string | null {
  if (!raw) return null;
  const s = raw.toUpperCase().replace(/[\s-]/g, '');
  if (!/^[A-Z]{4}\d{7}$/.test(s)) return 'Format: 4 letters + 7 digits (e.g. MSNU8895448)';
  return null;
}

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
  if (diff < 0) diff += 24 * 60;
  const result = diff - pause;
  return result >= 0 ? minToHHMM(result) : '';
}

// All activities in display order: suggested ones can be highlighted by parent
const ALL_ACTIVITIES = ['start', 'couple', 'decouple', 'pick up', 'drop off', 'stop'] as const;

interface Props {
  row: TripRow;
  index: number;
  previousKm?: string;
  onChange: (row: TripRow) => void;
  onDelete: () => void;
  canDelete: boolean;
  /** Activities to visually highlight as "most likely next" — does NOT restrict choice */
  suggestedActivities?: string[];
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

export default function TripRowCard({
  row, index, previousKm, onChange, onDelete, canDelete, suggestedActivities = [],
}: Props) {
  const { t } = useLang();
  const fields = getFieldVisibility(row.werkzaamheden);
  const containerError = validateContainerNr(row.containerNr);

  // Currently selected activity (first one for primary logic)
  const selectedActs = row.werkzaamheden
    ? row.werkzaamheden.split(',').map(s => s.trim()).filter(Boolean)
    : [];
  const primaryAct = selectedActs[0] ?? '';

  function set<K extends keyof TripRow>(key: K, val: TripRow[K]) {
    const updated = { ...row, [key]: val };
    if (key === 'aankomsttijd' || key === 'vertrektijd' || key === 'genotenPauze') {
      const a = key === 'aankomsttijd' ? (val as string) : updated.aankomsttijd;
      const v = key === 'vertrektijd' ? (val as string) : updated.vertrektijd;
      const pause = key === 'genotenPauze' ? (val as string) : updated.genotenPauze;
      updated.dagTotaal = calcDagTotaal(a, v, pause);
    }
    onChange(updated);
  }

  function handleActivityToggle(act: string) {
    // Simple single-select for clean state machine; tap again to deselect
    const newWerk = primaryAct === act ? '' : act;
    const newFields = getFieldVisibility(newWerk);

    const updated: TripRow = { ...row, werkzaamheden: newWerk };

    // Migrate time to correct column when switching activity
    if (newWerk && newFields.timeType !== 'both') {
      if (newFields.timeType === 'vertrek' && row.aankomsttijd && !row.vertrektijd) {
        updated.vertrektijd = row.aankomsttijd;
        updated.aankomsttijd = '';
      } else if (newFields.timeType === 'aankomst' && row.vertrektijd && !row.aankomsttijd) {
        updated.aankomsttijd = row.vertrektijd;
        updated.vertrektijd = '';
      }
    }
    onChange(updated);
  }

  // Single time value and label based on activity
  const timeValue = fields.timeType === 'vertrek' ? row.vertrektijd : row.aankomsttijd;
  const timeLabel = fields.timeType === 'vertrek' ? t.fieldVertrek : t.fieldAankomst;

  function handleTimeChange(v: string) {
    if (fields.timeType === 'vertrek') set('vertrektijd', v);
    else set('aankomsttijd', v);
  }

  return (
    <View style={styles.card}>
      {/* ── Header ── */}
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{t.ritLabel} {index + 1}</Text>
        {canDelete && (
          <TouchableOpacity onPress={onDelete} style={styles.deleteBtn}>
            <Text style={styles.deleteTxt}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* ── Activity picker — FIRST ──
          All 6 options always visible. Suggested ones are brighter.
          No option is locked out — driver can always pick freely. */}
      <View style={styles.activityGrid}>
        {ALL_ACTIVITIES.map(act => {
          const meta = ACTIVITY_META[act];
          const isSelected = selectedActs.includes(act);
          const isSuggested = suggestedActivities.includes(act);
          const isOther = !isSuggested && suggestedActivities.length > 0;
          return (
            <TouchableOpacity
              key={act}
              style={[
                styles.actChip,
                { borderColor: meta.borderColor, backgroundColor: meta.inactiveBg },
                isSelected && { backgroundColor: meta.activeBg, borderColor: meta.activeBg },
                isOther && styles.actChipMuted,
              ]}
              onPress={() => handleActivityToggle(act)}
              activeOpacity={0.7}
            >
              <Text style={styles.actIcon}>{meta.icon}</Text>
              <Text style={[
                styles.actLabel,
                { color: isSelected ? meta.activeText : meta.inactiveText },
                isOther && styles.actLabelMuted,
              ]}>
                {meta.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* ── Location + Time ── */}
      <View style={[styles.row2, { alignItems: 'flex-start' }]}>
        <View style={styles.flex1}>
          <Field label={t.fieldPlaatsnaam}>
            <LocationInput value={row.plaatsnaam} onChange={v => set('plaatsnaam', v)} />
          </Field>
        </View>
        <View style={styles.timeCol}>
          {fields.timeType === 'both' ? (
            <>
              <Field label={t.fieldAankomst}>
                <TimePicker value={row.aankomsttijd} onChange={v => set('aankomsttijd', v)} />
              </Field>
              <Field label={t.fieldVertrek}>
                <TimePicker value={row.vertrektijd} onChange={v => set('vertrektijd', v)} />
              </Field>
            </>
          ) : (
            <Field label={timeLabel}>
              <TimePicker value={timeValue} onChange={handleTimeChange} />
            </Field>
          )}
        </View>
      </View>

      {/* ── Odometer — only for arrival events ── */}
      {fields.odometer && (
        <Field label={t.fieldKmStand}>
          <OdometerInput value={row.kmStand} onChange={v => set('kmStand', v)} previousValue={previousKm} />
        </Field>
      )}

      {/* ── Container + Rit Nr ── */}
      {(fields.container || fields.tripNr) && (
        <View style={styles.row2}>
          {fields.container && (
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
          )}
          {fields.tripNr && (
            <View style={{ width: 110 }}>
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
          )}
        </View>
      )}

      {/* ── Break + Day Total — only for stop ── */}
      {fields.break_ && (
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
      )}

      {/* ── CAO correction — always, but subtle ── */}
      <Field label={t.fieldCorrectie}>
        <TextInput
          value={row.correctieCao}
          onChangeText={v => set('correctieCao', v)}
          style={[styles.input, styles.inputSmall]}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="—"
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
  cardHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10,
  },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#1565C0' },
  deleteBtn: {
    backgroundColor: '#ffebee', borderRadius: 14,
    width: 28, height: 28, justifyContent: 'center', alignItems: 'center',
  },
  deleteTxt: { color: '#c62828', fontSize: 13, fontWeight: '700' },

  // Activity grid: 3 columns, 2 rows
  activityGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10,
  },
  actChip: {
    flexBasis: '31%', flexGrow: 1,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderRadius: 8,
    paddingVertical: 8, paddingHorizontal: 4, gap: 4,
  },
  actChipMuted: { opacity: 0.45 },
  actIcon: { fontSize: 14 },
  actLabel: { fontSize: 12, fontWeight: '600' },
  actLabelMuted: {},

  row2: { flexDirection: 'row', gap: 8 },
  flex1: { flex: 1 },
  timeCol: { width: 100 },

  field: { marginBottom: 8 },
  label: { fontSize: 10, color: '#666', marginBottom: 3, fontWeight: '600', textTransform: 'uppercase' },

  input: {
    borderWidth: 1, borderColor: '#ccc', borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 6, fontSize: 14, backgroundColor: '#fff',
  },
  inputSmall: { fontSize: 12, color: '#555', paddingVertical: 4 },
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
