import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { TripRow } from '../types';
import { ACTIVITY_META } from '../utils/dayState';
import { useLang } from '../i18n/LanguageContext';
import { getActLabel } from '../i18n/translations';

interface Props {
  row: TripRow;
  onEdit: () => void;
  isLast?: boolean; // the most recent event gets a slightly different style
}

export default function EventSummaryCard({ row, onEdit, isLast }: Props) {
  const { t } = useLang();
  const acts = row.werkzaamheden
    ? row.werkzaamheden.split(',').map(s => s.trim()).filter(Boolean)
    : [];
  const primary = acts[0] ?? '';
  const meta = ACTIVITY_META[primary];

  const time = row.aankomsttijd || row.vertrektijd;
  const timeLabel = row.vertrektijd && !row.aankomsttijd ? t.timeDepShort : t.timeArrShort;

  return (
    <View style={[styles.card, isLast && styles.cardLast]}>
      {/* Activity badge */}
      {meta ? (
        <View style={[styles.badge, { backgroundColor: meta.activeBg }]}>
          <Text style={styles.badgeIcon}>{meta.icon}</Text>
          <Text style={styles.badgeLabel}>{getActLabel(primary, t)}</Text>
        </View>
      ) : (
        <View style={[styles.badge, styles.badgeEmpty]}>
          <Text style={styles.badgeLabel}>—</Text>
        </View>
      )}

      {/* Details */}
      <View style={styles.details}>
        <View style={styles.row}>
          {row.plaatsnaam ? (
            <Text style={styles.location} numberOfLines={1}>📍 {row.plaatsnaam}</Text>
          ) : null}
          {time ? (
            <Text style={styles.time}>{timeLabel} {time}</Text>
          ) : null}
        </View>
        <View style={styles.row}>
          {row.kmStand ? <Text style={styles.chip}>🛣 {row.kmStand}</Text> : null}
          {row.containerNr ? <Text style={styles.chip}>📦 {row.containerNr}</Text> : null}
          {row.ritNr ? <Text style={styles.chip}>#{row.ritNr}</Text> : null}
        </View>
      </View>

      {/* Edit button */}
      <TouchableOpacity onPress={onEdit} style={styles.editBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <Text style={styles.editTxt}>✏️</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#f5f5f5', borderRadius: 10, padding: 10, marginBottom: 6,
    borderWidth: 1, borderColor: '#e0e0e0',
  },
  cardLast: {
    backgroundColor: '#e8f0fe', borderColor: '#1565C0', borderWidth: 1.5,
  },
  badge: {
    borderRadius: 8, paddingHorizontal: 8, paddingVertical: 6,
    alignItems: 'center', minWidth: 64,
  },
  badgeEmpty: { backgroundColor: '#e0e0e0' },
  badgeIcon: { fontSize: 16, fontWeight: '700', color: '#fff' },
  badgeLabel: { fontSize: 10, fontWeight: '700', color: '#fff', marginTop: 1 },
  details: { flex: 1, gap: 3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  location: { fontSize: 13, fontWeight: '600', color: '#222', flex: 1 },
  time: { fontSize: 12, color: '#555', fontWeight: '500' },
  chip: { fontSize: 11, color: '#444', backgroundColor: '#fff', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  editBtn: { padding: 6 },
  editTxt: { fontSize: 18 },
});
