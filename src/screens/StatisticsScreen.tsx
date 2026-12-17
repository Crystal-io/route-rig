import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Dimensions, Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { DagstaatForm } from '../types';
import { getAllDagstaten } from '../storage/db';
import { useLang } from '../i18n/LanguageContext';
import { getActLabel } from '../i18n/translations';
import { toDateStr } from '../utils/dayForm';
import ActivityIcon from '../components/ActivityIcon';

const { width: SW } = Dimensions.get('window');

type Period = 'dag' | 'week' | 'maand' | '3m';

// ── Pure date + data utilities ─────────────────────────────────────────────────
//
// All of these work with "YYYY-MM-DD" strings on the driver's own calendar date.
// Never `new Date(dateStr)` to parse one, and never `.toISOString()` to produce one:
// both go through UTC, which — for a driver ahead of UTC (NL/BE) — shows "yesterday"
// as "today" for the first hour or two after local midnight. Use parseDateStr /
// toDateStr instead, same as the rest of the app (see utils/dayForm.ts).
function todayStr(): string { return toDateStr(new Date()); }

function parseDateStr(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function addDays(dateStr: string, n: number): string {
  const d = parseDateStr(dateStr);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}

function isoToDateStr(iso: string): string { return iso.slice(0, 10); }

function isoWeekNum(d: Date): number {
  const jan4 = new Date(d.getFullYear(), 0, 4);
  const startW1 = new Date(jan4);
  startW1.setDate(jan4.getDate() - ((jan4.getDay() + 6) % 7));
  return Math.floor((d.getTime() - startW1.getTime()) / (7 * 86400000)) + 1;
}

function getWeekRange(anchor: string): { start: string; end: string; weekNr: number } {
  const d = parseDateStr(anchor);
  const dow = d.getDay();
  const mon = new Date(d); mon.setDate(d.getDate() + (dow === 0 ? -6 : 1 - dow));
  const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
  return {
    start: toDateStr(mon),
    end: toDateStr(sun),
    weekNr: isoWeekNum(mon),
  };
}

function getMonthRange(anchor: string): { start: string; end: string } {
  const d = parseDateStr(anchor);
  return {
    start: toDateStr(new Date(d.getFullYear(), d.getMonth(), 1)),
    end:   toDateStr(new Date(d.getFullYear(), d.getMonth() + 1, 0)),
  };
}

function get3MonthRange(anchor: string): { start: string; end: string } {
  const d = parseDateStr(anchor);
  return {
    start: toDateStr(new Date(d.getFullYear(), d.getMonth() - 2, 1)),
    end: getMonthRange(anchor).end,
  };
}

function getWeeksInMonth(anchor: string): { start: string; end: string; weekNr: number }[] {
  const { start: mStart, end: mEnd } = getMonthRange(anchor);
  const result: { start: string; end: string; weekNr: number }[] = [];
  const first = parseDateStr(mStart);
  const dow = first.getDay();
  first.setDate(first.getDate() + (dow === 0 ? -6 : 1 - dow));
  let cur = first;
  while (true) {
    const ws = toDateStr(cur);
    const we = new Date(cur); we.setDate(cur.getDate() + 6);
    const weStr = toDateStr(we);
    if (ws > mEnd) break;
    result.push({
      start: ws < mStart ? mStart : ws,
      end:   weStr > mEnd ? mEnd : weStr,
      weekNr: isoWeekNum(cur),
    });
    cur = new Date(we); cur.setDate(we.getDate() + 1);
  }
  return result;
}

function navigateAnchor(period: Period, anchor: string, dir: -1 | 1): string {
  if (period === 'dag')   return addDays(anchor, dir);
  if (period === 'week')  return addDays(anchor, dir * 7);
  const d = parseDateStr(anchor);
  const months = period === 'maand' ? 1 : 3;
  return toDateStr(new Date(d.getFullYear(), d.getMonth() + dir * months, 1));
}

function isAtCurrentPeriod(period: Period, anchor: string): boolean {
  const today = todayStr();
  if (period === 'dag')   return anchor >= today;
  if (period === 'week')  return getWeekRange(anchor).end >= today;
  return getMonthRange(anchor).end >= today;
}

// ── Computation helpers ────────────────────────────────────────────────────────
function parseHHMM(s: string): number {
  if (!s) return 0;
  const [h, m] = s.split(':').map(Number);
  return isNaN(h) ? 0 : h + (m || 0) / 60;
}

function fmt(n: number, dec = 0): string { return n.toFixed(dec).replace('.', ','); }

function computeKm(f: DagstaatForm): number {
  const b = parseFloat(f.beginstandKm || '0');
  const e = parseFloat(f.eindstandKm || '0');
  return e > b ? Math.round(e - b) : 0;
}

// A day can have more than one stop (two shifts) → add them up
function stopRows(f: DagstaatForm) { return f.rows.filter(r => r.werkzaamheden === 'stop'); }

function computeHours(f: DagstaatForm): number {
  return Math.round(stopRows(f).reduce((s, r) => s + parseHHMM(r.dagTotaal), 0) * 10) / 10;
}

function computePauzeMin(f: DagstaatForm): number {
  return stopRows(f).reduce((s, r) => s + (parseInt(r.genotenPauze || '0', 10) || 0), 0);
}

function computeDiesel(f: DagstaatForm): number {
  return parseFloat(f.aantalLitersDiesel || '0') || 0;
}

function countActivities(forms: DagstaatForm[]): Record<string, number> {
  const c: Record<string, number> = {};
  for (const f of forms) {
    for (const r of f.rows) {
      for (const act of (r.werkzaamheden || '').split(',').map(a => a.trim()).filter(Boolean)) {
        c[act] = (c[act] || 0) + 1;
      }
    }
  }
  return c;
}

function sumForms(fs: DagstaatForm[]) {
  const totalKm     = fs.reduce((s, f) => s + computeKm(f), 0);
  const totalHours  = fs.reduce((s, f) => s + computeHours(f), 0);
  const avgHours    = fs.length ? Math.round(totalHours / fs.length * 10) / 10 : 0;
  const totalDiesel = Math.round(fs.reduce((s, f) => s + computeDiesel(f), 0));
  return { totalKm, avgHours, totalDiesel, trips: fs.length };
}

// ── Chart components ───────────────────────────────────────────────────────────
interface BarData { label: string; value: number; }

function BarChart({ data, chartH = 110, unit = '', barColor = '#1565C0', refLine }: {
  data: BarData[];
  chartH?: number;
  unit?: string;
  barColor?: string;
  refLine?: { value: number; label: string };
}) {
  if (!data.length) return null;
  const maxRaw = Math.max(...data.map(d => d.value), refLine?.value ?? 0);
  const max = maxRaw > 0 ? maxRaw * 1.18 : 1;
  const refPx = refLine ? (refLine.value / max) * chartH : null;

  return (
    <View style={{ position: 'relative', marginTop: 4 }}>
      {refLine && refPx !== null && (
        <View style={[bs.refRow, { bottom: 20 + refPx }]} pointerEvents="none">
          <Text style={bs.refLbl}>{refLine.label}</Text>
          <View style={{ flexDirection: 'row', flex: 1, height: 1.5, overflow: 'hidden' }}>
            {Array.from({ length: 40 }).map((_, i) => (
              <View key={i} style={{ flex: 1, height: 1.5, backgroundColor: i % 2 ? 'transparent' : '#e53935' }} />
            ))}
          </View>
        </View>
      )}
      <View style={[bs.row, { height: chartH + 20 }]}>
        {data.map((d, i) => {
          const bh = d.value > 0 ? Math.max((d.value / max) * chartH, 3) : 0;
          const overRef = refLine && d.value > refLine.value;
          const bc = overRef ? '#e53935' : barColor;
          return (
            <View key={i} style={bs.col}>
              {d.value > 0 && <Text style={bs.val}>{fmt(d.value)}{unit}</Text>}
              {d.value === 0 && <Text style={bs.valEmpty}>—</Text>}
              <View style={[bs.bar, { height: bh, backgroundColor: bc }]} />
              <Text style={bs.lbl} numberOfLines={1}>{d.label}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const bs = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end' },
  col: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  bar: { width: '72%', borderTopLeftRadius: 4, borderTopRightRadius: 4, marginBottom: 4 },
  val: { fontSize: 9, color: '#555', fontWeight: '600', marginBottom: 2 },
  valEmpty: { fontSize: 9, color: '#ccc', marginBottom: 2 },
  lbl: { fontSize: 9, color: '#888', textAlign: 'center', marginTop: 1 },
  refRow: { position: 'absolute', left: 0, right: 0, zIndex: 2, flexDirection: 'row', alignItems: 'center', gap: 4 },
  refLbl: { fontSize: 9, color: '#e53935', fontWeight: '700' },
});

interface ActivitySegment { act: string; label: string; count: number; color: string; }

function ActivityBar({ segments, noDataLabel }: { segments: ActivitySegment[]; noDataLabel: string }) {
  const total = segments.reduce((s, a) => s + a.count, 0);
  if (total === 0) return <Text style={cs.noData}>{noDataLabel}</Text>;
  return (
    <View>
      <View style={cs.stackRow}>
        {segments.filter(s => s.count > 0).map((seg, i) => (
          <View key={i} style={{ flex: seg.count, backgroundColor: seg.color, height: 22 }} />
        ))}
      </View>
      <View style={cs.legend}>
        {segments.filter(s => s.count > 0).map((seg, i) => (
          <View key={i} style={cs.legendItem}>
            <View style={[cs.dot, { backgroundColor: seg.color }]} />
            <ActivityIcon act={seg.act} size={11} />
            <Text style={cs.legendTxt}>{seg.label}</Text>
            <Text style={cs.legendNum}>{seg.count}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const cs = StyleSheet.create({
  stackRow: { flexDirection: 'row', borderRadius: 11, overflow: 'hidden', height: 22, marginBottom: 10 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 2 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendTxt: { fontSize: 11, color: '#555' },
  legendNum: { fontSize: 11, fontWeight: '700', color: '#333' },
  noData: { fontSize: 13, color: '#bbb', textAlign: 'center', paddingVertical: 16 },
});

function PauzeRow({ days }: { days: { label: string; pauze: number; hasData: boolean }[] }) {
  return (
    <View style={ps.row}>
      {days.map((d, i) => {
        const ok   = d.hasData && d.pauze >= 45;
        const warn = d.hasData && d.pauze > 0 && d.pauze < 45;
        return (
          <View key={i} style={ps.col}>
            <View style={[ps.dot, !d.hasData ? ps.dotNone : ok ? ps.dotOk : warn ? ps.dotWarn : ps.dotNone]}>
              {d.hasData && <Text style={ps.dotTxt}>{d.pauze}m</Text>}
            </View>
            <Text style={ps.lbl}>{d.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const ps = StyleSheet.create({
  row: { flexDirection: 'row', marginTop: 4 },
  col: { flex: 1, alignItems: 'center' },
  dot: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginBottom: 4 },
  dotOk:   { backgroundColor: '#43a047' },
  dotWarn: { backgroundColor: '#ff9800' },
  dotNone: { backgroundColor: '#e8eaf6' },
  dotTxt: { fontSize: 8, color: '#fff', fontWeight: '700' },
  lbl: { fontSize: 9, color: '#888' },
});

function StatCard({ icon, value, unit, label, color = '#1565C0' }: {
  icon: string; value: string; unit: string; label: string; color?: string;
}) {
  return (
    <View style={[sc.card, { borderLeftColor: color }]}>
      <Text style={sc.icon}>{icon}</Text>
      <Text style={[sc.value, { color }]}>{value}</Text>
      <Text style={sc.unit}>{unit}</Text>
      <Text style={sc.label}>{label}</Text>
    </View>
  );
}

const sc = StyleSheet.create({
  card: {
    flex: 1, minWidth: (SW - 56) / 2, backgroundColor: '#fff',
    borderRadius: 12, padding: 12, borderLeftWidth: 4,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  icon: { fontSize: 22, marginBottom: 4 },
  value: { fontSize: 22, fontWeight: '800', letterSpacing: -0.5 },
  unit: { fontSize: 11, color: '#888', marginTop: 1 },
  label: { fontSize: 11, color: '#aaa', marginTop: 2, fontWeight: '600' },
});

function ChartCard({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <View style={cc.card}>
      <Text style={cc.title}>{title}</Text>
      {children}
      {note ? <Text style={cc.note}>{note}</Text> : null}
    </View>
  );
}

const cc = StyleSheet.create({
  card: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 12,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  title: { fontSize: 13, fontWeight: '700', color: '#333', marginBottom: 10 },
  note: { fontSize: 10, color: '#aaa', marginTop: 8, textAlign: 'center' },
});

// ── Main screen ────────────────────────────────────────────────────────────────
interface Props { refreshTrigger?: number; }

export default function StatisticsScreen({ refreshTrigger }: Props) {
  const { t } = useLang();
  const [period, setPeriod] = useState<Period>('week');
  const [forms, setForms] = useState<DagstaatForm[]>([]);
  const [selectedDate, setSelectedDate] = useState(todayStr());
  const [showDatePicker, setShowDatePicker] = useState(false);

  useEffect(() => { getAllDagstaten().then(setForms); }, [refreshTrigger]);

  const months  = t.monthNamesShort as unknown as string[];
  const dowLbls = t.dowLabels       as unknown as string[];

  function dowLbl(dateStr: string) { return dowLbls[parseDateStr(dateStr).getDay()] ?? '?'; }

  function navLabel(p: Period, anchor: string): { main: string; sub: string } {
    if (p === 'dag') {
      if (anchor >= todayStr()) return { main: t.statsNavToday, sub: '' };
      const d = parseDateStr(anchor);
      return { main: `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`, sub: '' };
    }
    if (p === 'week') {
      const { start, end, weekNr } = getWeekRange(anchor);
      const ds = parseDateStr(start), de = parseDateStr(end);
      const sub = ds.getMonth() === de.getMonth()
        ? `${ds.getDate()}–${de.getDate()} ${months[de.getMonth()]}`
        : `${ds.getDate()} ${months[ds.getMonth()]}–${de.getDate()} ${months[de.getMonth()]}`;
      return { main: `${t.weekLabel} ${weekNr}`, sub };
    }
    if (p === 'maand') {
      const d = parseDateStr(anchor);
      const name = months[d.getMonth()];
      return { main: name.charAt(0).toUpperCase() + name.slice(1), sub: String(d.getFullYear()) };
    }
    const { start } = get3MonthRange(anchor);
    const ds = parseDateStr(start), de = parseDateStr(anchor);
    return { main: `${months[ds.getMonth()]}–${months[de.getMonth()]}`, sub: String(de.getFullYear()) };
  }

  const PERIODS_CFG = [
    { key: 'dag'   as Period, label: t.statsPeriodDay },
    { key: 'week'  as Period, label: t.statsPeriodWeek },
    { key: 'maand' as Period, label: t.statsPeriodMonth },
    { key: '3m'    as Period, label: t.statsPeriodQuarter },
  ];

  // ── Core data computation ──────────────────────────────────────────────────
  const { kmData, hoursData, dieselData, pauzeData, actForms, summaryForms, dayForms } = useMemo(() => {
    type Slot = { label: string; km: number; hours: number; diesel: number; forms: DagstaatForm[] };

    function daySlot(date: string) {
      const df = forms.filter(f => isoToDateStr(f.datum) === date);
      return {
        label: dowLbl(date),
        km:     df.reduce((s, f) => s + computeKm(f), 0),
        hours:  Math.round(df.reduce((s, f) => s + computeHours(f), 0) * 10) / 10,
        pauze:  df.reduce((s, f) => s + computePauzeMin(f), 0),
        diesel: Math.round(df.reduce((s, f) => s + computeDiesel(f), 0) * 10) / 10,
        trips:  df.length,
        forms:  df,
      };
    }

    function rangeSlot(start: string, end: string, label: string): Slot {
      const rf = forms.filter(f => { const d = isoToDateStr(f.datum); return d >= start && d <= end; });
      return {
        label,
        km:     rf.reduce((s, f) => s + computeKm(f), 0),
        hours:  Math.round(rf.reduce((s, f) => s + computeHours(f), 0) * 10) / 10,
        diesel: Math.round(rf.reduce((s, f) => s + computeDiesel(f), 0) * 10) / 10,
        forms:  rf,
      };
    }

    function pauze7ending(endDate: string) {
      return Array.from({ length: 7 }, (_, i) => {
        const ds = daySlot(addDays(endDate, i - 6));
        return { label: ds.label, pauze: ds.pauze, hasData: ds.trips > 0 };
      });
    }

    if (period === 'dag') {
      const df = forms.filter(f => isoToDateStr(f.datum) === selectedDate);
      const isToday = selectedDate >= todayStr();
      const selDate = parseDateStr(selectedDate);
      const lbl = isToday ? t.statsNavToday : `${selDate.getDate()} ${months[selDate.getMonth()]}`;
      const km      = df.reduce((s, f) => s + computeKm(f), 0);
      const hours   = Math.round(df.reduce((s, f) => s + computeHours(f), 0) * 10) / 10;
      const diesel  = Math.round(df.reduce((s, f) => s + computeDiesel(f), 0) * 10) / 10;
      return {
        kmData:    [{ label: lbl, value: km }],
        hoursData: [{ label: lbl, value: hours }],
        dieselData: diesel > 0 ? [{ label: lbl, value: diesel }] : [],
        pauzeData:  pauze7ending(selectedDate),
        actForms:   df,
        summaryForms: df,
        dayForms:   df,
      };
    }

    if (period === 'week') {
      const { start } = getWeekRange(selectedDate);
      const days = Array.from({ length: 7 }, (_, i) => daySlot(addDays(start, i)));
      const allForms = days.flatMap(d => d.forms);
      return {
        kmData:    days.map(d => ({ label: d.label, value: d.km })),
        hoursData: days.map(d => ({ label: d.label, value: d.hours })),
        dieselData: days.map(d => ({ label: d.label, value: d.diesel })),
        pauzeData: days.map(d => ({ label: d.label, pauze: d.pauze, hasData: d.trips > 0 })),
        actForms: allForms, summaryForms: allForms, dayForms: [],
      };
    }

    if (period === 'maand') {
      const { start: mStart, end: mEnd } = getMonthRange(selectedDate);
      const mForms = forms.filter(f => { const d = isoToDateStr(f.datum); return d >= mStart && d <= mEnd; });
      const slots  = getWeeksInMonth(selectedDate).map(w => rangeSlot(w.start, w.end, `W${w.weekNr}`));
      return {
        kmData:    slots.map(s => ({ label: s.label, value: s.km })),
        hoursData: slots.map(s => ({ label: s.label, value: s.hours })),
        dieselData: slots.map(s => ({ label: s.label, value: s.diesel })),
        pauzeData: pauze7ending(mEnd),
        actForms: mForms, summaryForms: mForms, dayForms: [],
      };
    }

    // 3m — 3 monthly bars
    const { start: qStart, end: qEnd } = get3MonthRange(selectedDate);
    const qForms = forms.filter(f => { const d = isoToDateStr(f.datum); return d >= qStart && d <= qEnd; });
    const d = parseDateStr(selectedDate);
    const monthBars = [0, 1, 2].map(i => {
      const md = new Date(d.getFullYear(), d.getMonth() - 2 + i, 1);
      const { start, end } = getMonthRange(toDateStr(md));
      const lbl = months[md.getMonth()].charAt(0).toUpperCase() + months[md.getMonth()].slice(1);
      return rangeSlot(start, end, lbl);
    });
    return {
      kmData:    monthBars.map(s => ({ label: s.label, value: s.km })),
      hoursData: monthBars.map(s => ({ label: s.label, value: s.hours })),
      dieselData: monthBars.map(s => ({ label: s.label, value: s.diesel })),
      pauzeData: pauze7ending(qEnd),
      actForms: qForms, summaryForms: qForms, dayForms: [],
    };
  }, [forms, period, selectedDate, t]); // eslint-disable-line react-hooks/exhaustive-deps

  const summary = useMemo(() => sumForms(summaryForms), [summaryForms]);

  const actSegments = useMemo((): ActivitySegment[] => {
    const counts = countActivities(actForms);
    return [
      { act: 'pick up',  label: t.actPickUp,   count: counts['pick up'] || 0, color: '#1565C0' },
      { act: 'drop off', label: t.actDropOff,  count: counts['drop off'] || 0, color: '#0288d1' },
      { act: 'load',     label: t.actLoad,     count: counts['load'] || 0, color: '#f9a825' },
      { act: 'unload',   label: t.actUnload,   count: counts['unload'] || 0, color: '#00897b' },
      { act: 'couple',   label: t.actCouple,   count: counts['couple'] || 0, color: '#7b1fa2' },
      { act: 'decouple', label: t.actDecouple, count: counts['decouple'] || 0, color: '#ad1457' },
      { act: 'start',    label: t.actStart,    count: counts['start'] || 0, color: '#43a047' },
      { act: 'stop',     label: t.actStop,     count: counts['stop'] || 0, color: '#e53935' },
    ];
  }, [actForms, t]);

  const canGoForward = !isAtCurrentPeriod(period, selectedDate);

  const handleDatePickerChange = useCallback((_: unknown, date?: Date) => {
    setShowDatePicker(false);
    if (date) setSelectedDate(toDateStr(date));
  }, []);

  if (forms.length === 0) {
    return (
      <View style={main.empty}>
        <Text style={main.emptyIcon}>📊</Text>
        <Text style={main.emptyTxt}>{t.statsNoDataTitle}</Text>
        <Text style={main.emptyHint}>{t.statsNoDataHint}</Text>
      </View>
    );
  }

  const { main: navMain, sub: navSub } = navLabel(period, selectedDate);

  return (
    <ScrollView style={main.scroll} contentContainerStyle={main.content}>
      {/* Period switcher */}
      <View style={main.switcher}>
        {PERIODS_CFG.map(p => (
          <TouchableOpacity
            key={p.key}
            style={[main.switchBtn, period === p.key && main.switchBtnActive]}
            onPress={() => setPeriod(p.key)}
          >
            <Text style={[main.switchTxt, period === p.key && main.switchTxtActive]}>{p.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Date navigator */}
      <View style={main.navBar}>
        <TouchableOpacity style={main.navArrow} onPress={() => setSelectedDate(navigateAnchor(period, selectedDate, -1))}>
          <Text style={main.navArrowTxt}>‹</Text>
        </TouchableOpacity>
        <TouchableOpacity style={main.navLabel} onPress={() => setShowDatePicker(true)} activeOpacity={0.7}>
          <Text style={main.navMain}>{navMain}</Text>
          {navSub ? <Text style={main.navSub}>{navSub}</Text> : null}
        </TouchableOpacity>
        <TouchableOpacity
          style={[main.navArrow, !canGoForward && main.navArrowDisabled]}
          onPress={() => { if (canGoForward) setSelectedDate(navigateAnchor(period, selectedDate, 1)); }}
          disabled={!canGoForward}
        >
          <Text style={[main.navArrowTxt, !canGoForward && main.navArrowDisabled]}>{canGoForward ? '›' : '·'}</Text>
        </TouchableOpacity>
      </View>

      {showDatePicker && (
        <DateTimePicker
          value={parseDateStr(selectedDate)}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          maximumDate={new Date()}
          onChange={handleDatePickerChange}
        />
      )}

      {/* Summary cards */}
      <View style={main.cards}>
        <StatCard icon="🛣" value={fmt(summary.totalKm)} unit="km" label={t.statsTotalKm} color="#1565C0" />
        <StatCard icon="⏱" value={fmt(summary.avgHours, 1)} unit={t.statsAvgHourUnit} label={t.statsWorkHours} color="#43a047" />
      </View>
      <View style={main.cards}>
        <StatCard icon="📋" value={String(summary.trips)} unit={t.historyRitten} label={t.statsDagstaten} color="#e65100" />
        <StatCard icon="⛽" value={fmt(summary.totalDiesel)} unit="L" label={t.statsDieselLabel} color="#6a1b9a" />
      </View>

      {/* KM chart */}
      <ChartCard title={t.statsKmTitle}>
        {kmData.every(d => d.value === 0)
          ? <Text style={main.noDataTxt}>{t.statsNoKmData}</Text>
          : <BarChart data={kmData} chartH={110} barColor="#1565C0" />
        }
      </ChartCard>

      {/* Hours chart */}
      <ChartCard title={t.statsHoursTitle} note={period !== 'dag' ? t.statsHoursNote : undefined}>
        {hoursData.every(d => d.value === 0)
          ? <Text style={main.noDataTxt}>{t.statsNoHoursData}</Text>
          : <BarChart
              data={hoursData}
              chartH={110}
              barColor="#43a047"
              refLine={period !== 'dag' ? { value: 9, label: t.statsEuMaxLabel } : undefined}
            />
        }
      </ChartCard>

      {/* Activities */}
      <ChartCard title={t.statsActivitiesTitle}>
        <ActivityBar segments={actSegments} noDataLabel={t.statsNoData} />
      </ChartCard>

      {/* Pauze compliance */}
      <ChartCard title={t.statsPauzeTitle} note={t.statsPauzeNote}>
        <PauzeRow days={pauzeData} />
      </ChartCard>

      {/* Diesel chart */}
      {dieselData.some(d => d.value > 0) && (
        <ChartCard title={t.statsDieselTitle}>
          <BarChart data={dieselData} chartH={90} barColor="#6a1b9a" unit="L" />
        </ChartCard>
      )}

      {/* Day detail — events list */}
      {period === 'dag' && dayForms.length > 0 && (
        <ChartCard title={t.statsTodayActionsTitle}>
          {dayForms.flatMap(f =>
            f.rows
              .filter(r => r.werkzaamheden)
              .sort((a, b) => (a.aankomsttijd || a.vertrektijd || '').localeCompare(b.aankomsttijd || b.vertrektijd || ''))
              .map(r => (
                <View key={r.id} style={main.actRow}>
                  <Text style={main.actTime}>{r.aankomsttijd || r.vertrektijd || '—'}</Text>
                  <View style={main.actBody}>
                    <Text style={main.actAct}>{getActLabel(r.werkzaamheden, t).toUpperCase()}</Text>
                    {r.plaatsnaam ? <Text style={main.actPlace}>{r.plaatsnaam}</Text> : null}
                    {r.kmStand    ? <Text style={main.actKm}>km {r.kmStand}</Text>    : null}
                  </View>
                </View>
              ))
          )}
        </ChartCard>
      )}

      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

const main = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: '#f0f4f8' },
  content: { padding: 14 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f0f4f8', padding: 30 },
  emptyIcon: { fontSize: 60, marginBottom: 16 },
  emptyTxt: { fontSize: 18, fontWeight: '600', color: '#333', textAlign: 'center' },
  emptyHint: { fontSize: 13, color: '#888', textAlign: 'center', marginTop: 8 },

  switcher: { flexDirection: 'row', backgroundColor: '#e8eaf6', borderRadius: 12, padding: 3, marginBottom: 10, gap: 2 },
  switchBtn: { flex: 1, borderRadius: 10, paddingVertical: 8, alignItems: 'center' },
  switchBtnActive: { backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 3, elevation: 2 },
  switchTxt: { fontSize: 12, fontWeight: '600', color: '#888' },
  switchTxtActive: { color: '#1565C0' },

  navBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#fff', borderRadius: 12, marginBottom: 12,
    paddingVertical: 6, paddingHorizontal: 4,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  navArrow: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 22 },
  navArrowDisabled: { opacity: 0.3 },
  navArrowTxt: { fontSize: 28, fontWeight: '300', color: '#1565C0', lineHeight: 32 },
  navLabel: { flex: 1, alignItems: 'center', paddingVertical: 4 },
  navMain: { fontSize: 15, fontWeight: '700', color: '#222' },
  navSub: { fontSize: 11, color: '#888', marginTop: 1 },

  cards: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  noDataTxt: { fontSize: 13, color: '#bbb', textAlign: 'center', paddingVertical: 20 },

  actRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  actTime: { fontSize: 13, fontWeight: '700', color: '#1565C0', width: 44 },
  actBody: { flex: 1 },
  actAct: { fontSize: 11, fontWeight: '800', color: '#333', letterSpacing: 0.5 },
  actPlace: { fontSize: 12, color: '#555', marginTop: 1 },
  actKm: { fontSize: 11, color: '#888', marginTop: 1 },
});
