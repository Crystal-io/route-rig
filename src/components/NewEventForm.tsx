import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Alert,
} from 'react-native';
import { TripRow } from '../types';
import {
  DayStateSummary, ACTIVITY_META, ACTIVITY_ORDER, getFieldVisibility, prefillsContainer, prefillsLocation,
} from '../utils/dayState';
import { useLang } from '../i18n/LanguageContext';
import { getActLabel } from '../i18n/translations';
import TimePicker from './TimePicker';
import LocationInput from './LocationInput';
import OdometerInput from './OdometerInput';
import BreakPicker from './BreakPicker';

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function timeToMin(t: string): number | null {
  if (!t) return null;
  const [h, m] = t.split(':').map(Number);
  if (isNaN(h) || isNaN(m)) return null;
  return h * 60 + m;
}
function minToHHMM(min: number): string {
  return String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0');
}
function calcDagTotaal(a: string, v: string, pauseMin: string): string {
  const am = timeToMin(a), vm = timeToMin(v);
  if (am === null || vm === null) return '';
  const pause = parseInt(pauseMin, 10) || 0;
  let diff = vm - am;
  if (diff < 0) diff += 24 * 60;
  const res = diff - pause;
  return res >= 0 ? minToHHMM(res) : '';
}

function containerNrInvalid(raw: string): boolean {
  if (!raw) return false;
  const s = raw.toUpperCase().replace(/[\s-]/g, '');
  return !/^[A-Z]{4}\d{7}$/.test(s);
}

function makeDraft(dayState: DayStateSummary): TripRow {
  const suggested = dayState.suggestions[0] ?? '';
  return {
    id: uid(),
    plaatsnaam: '',
    kmStand: '',
    aankomsttijd: '',
    vertrektijd: '',
    dagTotaal: '',
    genotenPauze: '',
    correctieCao: '',
    // pre-fill the container that is already on the truck
    containerNr: prefillsContainer(suggested) ? (dayState.activeContainerNr ?? '') : '',
    ritNr: '',
    werkzaamheden: suggested,
  };
}

interface Props {
  dayState: DayStateSummary;
  previousKm?: string;
  onSave: (row: TripRow) => void;
}

export default function NewEventForm({ dayState, previousKm, onSave }: Props) {
  const { t } = useLang();
  const [draft, setDraft] = useState<TripRow>(() => makeDraft(dayState));

  // When day state changes (new event saved), reset the draft for the next event
  useEffect(() => {
    setDraft(makeDraft(dayState));
  }, [dayState.phase, dayState.activeContainerNr]);

  const fields = getFieldVisibility(draft.werkzaamheden);
  const containerErr = containerNrInvalid(draft.containerNr);
  const timeValue = fields.timeType === 'vertrek' ? draft.vertrektijd : draft.aankomsttijd;
  const timeLabel = fields.timeType === 'vertrek' ? t.fieldVertrek : t.fieldAankomst;

  function set<K extends keyof TripRow>(key: K, val: TripRow[K]) {
    setDraft(d => {
      const updated = { ...d, [key]: val };
      if (key === 'aankomsttijd' || key === 'vertrektijd' || key === 'genotenPauze') {
        updated.dagTotaal = calcDagTotaal(
          key === 'aankomsttijd' ? (val as string) : updated.aankomsttijd,
          key === 'vertrektijd' ? (val as string) : updated.vertrektijd,
          key === 'genotenPauze' ? (val as string) : updated.genotenPauze,
        );
      }
      return updated;
    });
  }

  function handleTimeChange(v: string) {
    if (fields.timeType === 'vertrek') set('vertrektijd', v);
    else set('aankomsttijd', v);
  }

  function handleActivityToggle(act: string) {
    // Activity is required — never deselect, only switch to another
    if (draft.werkzaamheden === act) return;
    const newWerk = act;
    const newFields = getFieldVisibility(newWerk);
    setDraft(d => {
      const updated = { ...d, werkzaamheden: newWerk };
      // migrate time to right column
      if (newWerk && newFields.timeType !== 'both') {
        if (newFields.timeType === 'vertrek' && d.aankomsttijd && !d.vertrektijd) {
          updated.vertrektijd = d.aankomsttijd;
          updated.aankomsttijd = '';
        } else if (newFields.timeType === 'aankomst' && d.vertrektijd && !d.aankomsttijd) {
          updated.aankomsttijd = d.vertrektijd;
          updated.vertrektijd = '';
        }
      }
      // pre-fill location from same stop (couple/pick up/load = you're still there)
      if (prefillsLocation(act)) {
        if (!updated.plaatsnaam && dayState.lastLocation) {
          updated.plaatsnaam = dayState.lastLocation;
        }
      }
      // pre-fill the container that is already on the truck
      if (prefillsContainer(act) && !updated.containerNr && dayState.activeContainerNr) {
        updated.containerNr = dayState.activeContainerNr;
      }
      return updated;
    });
  }

  function handleSave() {
    if (!draft.werkzaamheden) {
      Alert.alert(t.alertSelectActivity);
      return;
    }
    if (fields.timeType === 'aankomst' && !draft.aankomsttijd) {
      Alert.alert(t.alertFillArrival);
      return;
    }
    if (fields.timeType === 'vertrek' && !draft.vertrektijd) {
      Alert.alert(t.alertFillDeparture);
      return;
    }
    onSave({ ...draft });
  }

  return (
    <View style={styles.wrap}>
      {/* Header */}
      <Text style={styles.sectionLabel}>{t.newEvent}</Text>

      {/* Time — full-width tap row, label left / value right */}
      <TimePicker
        value={timeValue}
        onChange={handleTimeChange}
        required={!timeValue}
        label={timeLabel}
      />

      {/* Activity selector — one pair per row, all always visible */}
      <View style={styles.actGrid}>
        {ACTIVITY_ORDER.map(act => {
          const meta = ACTIVITY_META[act];
          const isSelected = draft.werkzaamheden === act;
          const isSuggested = dayState.suggestions.includes(act);
          return (
            <TouchableOpacity
              key={act}
              style={[
                styles.actChip,
                { borderColor: meta.borderColor, backgroundColor: meta.inactiveBg },
                isSuggested && !isSelected && styles.actChipSuggested,
                isSelected && [
                  styles.actChipSelected,
                  {
                    backgroundColor: meta.activeBg,
                    borderColor: 'rgba(255,255,255,0.75)',
                    shadowColor: meta.borderColor,
                  },
                ],
                !isSuggested && !isSelected && styles.actChipMuted,
              ]}
              onPress={() => handleActivityToggle(act)}
              activeOpacity={0.7}
            >
              {isSelected && <Text style={styles.actCheck}>✓</Text>}
              <Text style={[
                styles.actIcon,
                { color: isSelected ? meta.activeText : meta.inactiveText },
                isSelected && styles.actIconSelected,
              ]}>
                {meta.icon}
              </Text>
              <Text numberOfLines={1} style={[
                styles.actLabel,
                { color: isSelected ? meta.activeText : meta.inactiveText },
                isSelected && styles.actLabelSelected,
              ]}>
                {getActLabel(act, t)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Location — full width */}
      <View style={styles.fieldWrap}>
        <Text style={styles.fieldLabel}>{t.fieldPlaatsnaam}</Text>
        <LocationInput value={draft.plaatsnaam} onChange={v => set('plaatsnaam', v)} />
      </View>

      {/* Odometer */}
      {fields.odometer && (
        <View style={styles.fieldWrap}>
          <Text style={styles.fieldLabel}>{t.fieldKmStand}</Text>
          <OdometerInput value={draft.kmStand} onChange={v => set('kmStand', v)} previousValue={previousKm} />
        </View>
      )}

      {/* Rit Nr — full width (long numbers from logistics company) */}
      {fields.tripNr && (
        <View style={styles.fieldWrap}>
          <Text style={styles.fieldLabel}>{t.fieldRitNr}</Text>
          <TextInput
            value={draft.ritNr}
            onChangeText={v => set('ritNr', v)}
            placeholder="613652012"
            style={styles.input}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>
      )}

      {/* Container Nr — full width, below rit nr */}
      {fields.container && (
        <View style={styles.fieldWrap}>
          <Text style={styles.fieldLabel}>{t.fieldContainerNr}</Text>
          <TextInput
            value={draft.containerNr}
            onChangeText={v => set('containerNr', v.toUpperCase())}
            placeholder="MSNU8895448"
            style={[styles.input, containerErr && styles.inputErr]}
            autoCapitalize="characters"
            autoCorrect={false}
          />
          {containerErr && <Text style={styles.errTxt}>{t.containerFormat}</Text>}
        </View>
      )}

      {/* Break + Day Total — only for stop */}
      {fields.break_ && (
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.fieldLabel}>{t.fieldPauze}</Text>
            <BreakPicker value={draft.genotenPauze} onChange={v => set('genotenPauze', v)} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.fieldLabel}>{t.fieldDagTotaal}</Text>
            <View style={styles.readonlyBox}>
              <Text style={styles.readonlyTxt}>{draft.dagTotaal || '—'}</Text>
              <Text style={styles.readonlyHint}>auto</Text>
            </View>
          </View>
        </View>
      )}

      {/* Save */}
      <TouchableOpacity
        style={[styles.saveBtn, !draft.werkzaamheden && styles.saveBtnDisabled]}
        onPress={handleSave}
        activeOpacity={0.8}
      >
        <Text style={styles.saveBtnTxt}>{t.btnSave}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: '#f0f4ff', borderRadius: 12, padding: 12,
    borderWidth: 1.5, borderColor: '#1565C0', marginBottom: 10,
  },
  sectionLabel: {
    fontSize: 11, fontWeight: '700', color: '#1565C0',
    textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10,
  },

  actGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  actChip: {
    flexBasis: '48%', flexGrow: 1, minHeight: 44,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderRadius: 8, paddingVertical: 6, paddingHorizontal: 4, gap: 6,
  },
  // State 1 — not relevant right now
  actChipMuted: { opacity: 0.35 },
  // State 2 — suggested: slightly thicker border so it stands out from muted
  actChipSuggested: { borderWidth: 2 },
  // State 3 — selected: white ring border + elevation + ✓ indicator
  actChipSelected: {
    borderWidth: 2.5,
    elevation: 6,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 5,
  },
  actCheck: {
    fontSize: 12, color: '#fff', fontWeight: '900', marginRight: -2,
  },
  actIcon: { fontSize: 15, fontWeight: '700' },
  actIconSelected: { fontSize: 16 },
  actLabel: { flexShrink: 1, fontSize: 13, fontWeight: '600' },
  actLabelSelected: { fontWeight: '800', letterSpacing: 0.1 },

  fieldWrap: { marginBottom: 8 },

  fieldLabel: { fontSize: 10, color: '#555', fontWeight: '600', textTransform: 'uppercase', marginBottom: 3 },
  required: { color: '#e53935', fontSize: 11 },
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

  saveBtn: {
    backgroundColor: '#1565C0', borderRadius: 10,
    paddingVertical: 13, alignItems: 'center', marginTop: 8,
  },
  saveBtnDisabled: { backgroundColor: '#90a4ae' },
  saveBtnTxt: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
