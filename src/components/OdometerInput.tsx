import React, { useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { useLang } from '../i18n/LanguageContext';
import { T } from '../i18n/translations';

interface Props {
  value: string;
  onChange: (v: string) => void;
  previousValue?: string;
}

const MAX_JUMP = 500;

type DeltaState =
  | { kind: 'ok'; km: number }
  | { kind: 'error'; msg: string }
  | { kind: 'none' };

function calcDelta(value: string, prev: string | undefined, t: T): DeltaState {
  if (!prev || !value) return { kind: 'none' };
  const n = parseInt(value, 10);
  const p = parseInt(prev, 10);
  if (isNaN(n) || isNaN(p)) return { kind: 'none' };
  const diff = n - p;
  if (diff < 0) return { kind: 'error', msg: t.odometerTooLow(diff) };
  if (diff > MAX_JUMP) return { kind: 'error', msg: t.odometerTooHigh(diff, MAX_JUMP) };
  return { kind: 'ok', km: diff };
}

export default function OdometerInput({ value, onChange, previousValue }: Props) {
  const { t } = useLang();
  const inputRef = useRef<TextInput>(null);
  const delta = calcDelta(value, previousValue, t);

  // Track whether the user has manually edited this field.
  // If not, keep it in sync with previousValue (e.g. previousValue arrives
  // late because the form state loaded async or the driver filled row N-1
  // after this component already mounted).
  const userEdited = useRef(false);

  useEffect(() => {
    if (!userEdited.current && previousValue && !value) {
      onChange(previousValue);
    }
  }, [previousValue]);

  function handleChange(v: string) {
    userEdited.current = true;
    onChange(v.replace(/\D/g, ''));
  }

  function handleClear() {
    userEdited.current = false; // allow re-sync if driver clears and previousValue is set
    onChange('');
    setTimeout(() => inputRef.current?.focus(), 50);
  }

  const hasError = delta.kind === 'error';

  return (
    <View>
      {/* Previous value label */}
      {previousValue ? (
        <Text style={styles.prevLabel} selectable>
          {t.odometerPrev(previousValue)}
        </Text>
      ) : null}

      {/* Main input row */}
      <View style={[styles.box, hasError && styles.boxError]}>
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={handleChange}
          keyboardType="numeric"
          placeholder={previousValue ?? '1072355'}
          placeholderTextColor="#aaa"
          style={styles.input}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {value ? (
          <TouchableOpacity onPress={handleClear} style={styles.clearBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={styles.clearTxt}>✕</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Delta badge */}
      {delta.kind === 'ok' && delta.km > 0 && (
        <View style={styles.badgeGood}>
          <Text style={styles.badgeGoodTxt}>↑ +{delta.km} km</Text>
        </View>
      )}
      {delta.kind === 'ok' && delta.km === 0 && (
        <View style={styles.badgeNeutral}>
          <Text style={styles.badgeNeutralTxt}>{t.odometerSame}</Text>
        </View>
      )}
      {delta.kind === 'error' && (
        <View style={styles.badgeBad}>
          <Text style={styles.badgeBadTxt}>↓ {delta.msg}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  prevLabel: {
    fontSize: 11, color: '#90a4ae', marginBottom: 4,
    fontStyle: 'italic',
  },
  box: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: '#ccc', borderRadius: 8,
    backgroundColor: '#fff', paddingHorizontal: 10,
  },
  boxError: { borderColor: '#e53935', borderWidth: 1.5 },
  input: {
    flex: 1, fontSize: 20, fontWeight: '500',
    color: '#1a1a1a', paddingVertical: 10,
    letterSpacing: 0.5,
  },
  clearBtn: { padding: 4 },
  clearTxt: { fontSize: 15, color: '#aaa' },

  badgeGood: {
    marginTop: 5, alignSelf: 'flex-start',
    backgroundColor: '#e8f5e9', borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 3,
    borderWidth: 0.5, borderColor: '#a5d6a7',
  },
  badgeGoodTxt: { fontSize: 12, color: '#2e7d32', fontWeight: '600' },

  badgeNeutral: {
    marginTop: 5, alignSelf: 'flex-start',
    backgroundColor: '#f5f5f5', borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 3,
    borderWidth: 0.5, borderColor: '#e0e0e0',
  },
  badgeNeutralTxt: { fontSize: 12, color: '#757575', fontWeight: '500' },

  badgeBad: {
    marginTop: 5, alignSelf: 'flex-start',
    backgroundColor: '#ffebee', borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 3,
    borderWidth: 0.5, borderColor: '#ef9a9a',
  },
  badgeBadTxt: { fontSize: 12, color: '#c62828', fontWeight: '600' },
});
