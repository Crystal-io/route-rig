import React, { useEffect, useState, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { DagstaatForm } from '../types';
import { getAllDagstaten } from '../storage/db';
import { useLang } from '../i18n/LanguageContext';
import { getActLabel } from '../i18n/translations';

const { width: SW } = Dimensions.get('window');

type Period = 'dag' | 'week' | 'maand' | '3m';

// ── Pure data helpers (no locale dependency) ──────────────────────────────────
function parseHHMM(s: string): number {
  if (!s) return 0;
  const parts = s.split(':');
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1] || '0', 10);
  return isNaN(h) ? 0 : h + m / 60;
}

function fmt(n: number, dec = 0): string {
  return n.toFixed(dec).replace('.', ',');
}

function computeKm(f: DagstaatForm): number {
  const b = parseFloat(f.beginstandKm || '0');
  const e = parseFloat(f.eindstandKm || '0');
  return e > b ? Math.round(e - b) : 0;
}

function computeHours(f: DagstaatForm): number {
  const stop = f.rows.find(r => r.werkzaamheden === 'stop');
  return stop ? Math.round(parseHHMM(stop.dagTotaal) * 10) / 10 : 0;
}

function computePauzeMin(f: DagstaatForm): number {
  const stop = f.rows.find(r => r.werkzaamheden === 'stop');
  return stop ? (parseInt(stop.genotenPauze || '0', 10) || 0) : 0;
}

function computeDiesel(f: DagstaatForm): number {
  return parseFloat(f.aantalLitersDiesel || '0') || 0;
}

function isoToDateStr(iso: string): string { return iso.slice(0, 10); }

function todayStr(): string { return new Date().toISOString().slice(0, 10); }

function addDays(dateStr: string, n: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

function isoWeek(d: Date): number {
  const jan4 = new Date(d.getFullYear(), 0, 4);
  const startOfWeek1 = new Date(jan4);
  startOfWeek1.setDate(jan4.getDate() - ((jan4.getDay() + 6) % 7));
  const diff = d.getTime() - startOfWeek1.getTime();
  return Math.floor(diff / (7 * 86400000)) + 1;
}

function countActivities(forms: DagstaatForm[]): Record<string, number> {
  const c: Record<string, number> = {};
  for (const f of forms) {
    for (const r of f.rows) {
      if (r.werkzaamheden) {
        for (const act of r.werkzaamheden.split(',').map(a => a.trim()).filter(Boolean)) {
          c[act] = (c[act] || 0) + 1;
        }
      }
    }
  }
  return c;
}

interface DaySlot { date: string; km: number; hours: number; pauze: number; diesel: number; trips: number; }
interface WeekSlot { label: string; km: number; hours: number; diesel: number; trips: number; }

function getLast7DaysRaw(forms: DagstaatForm[]): DaySlot[] {
  const today = todayStr();
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    const df = forms.filter(f => isoToDateStr(f.datum) === date);
    return {
      date,
      km: df.reduce((s, f) => s + computeKm(f), 0),
      hours: Math.round(df.reduce((s, f) => s + computeHours(f), 0) * 10) / 10,
      pauze: df.reduce((s, f) => s + computePauzeMin(f), 0),
      diesel: Math.round(df.reduce((s, f) => s + computeDiesel(f), 0) * 10) / 10,
      trips: df.length,
    };
  });
}

function getLastNWeeks(forms: DagstaatForm[], n: number): WeekSlot[] {
  const today = new Date();
  return Array.from({ length: n }, (_, i) => {
    const weekEndD = new Date(today);
    weekEndD.setDate(today.getDate() - (n - 1 - i) * 7);
    const weekStartD = new Date(weekEndD);
    weekStartD.setDate(weekEndD.getDate() - 6);
    const start = weekStartD.toISOString().slice(0, 10);
    const end = weekEndD.toISOString().slice(0, 10);
    const wf = forms.filter(f => { const d = isoToDateStr(f.datum); return d >= start && d <= end; });
    return {
      label: `W${isoWeek(weekEndD)}`,
      km: wf.reduce((s, f) => s + computeKm(f), 0),
      hours: Math.round(wf.reduce((s, f) => s + computeHours(f), 0) * 10) / 10,
      diesel: Math.round(wf.reduce((s, f) => s + computeDiesel(f), 0) * 10) / 10,
      trips: wf.length,
    };
  });
}

// ── Chart components ──────────────────────────────────────────────────────────
interface BarData { label: string; value: number; color?: string; }

function BarChart({ data, chartH = 110, unit = '', refLine, barColor = '#1565C0' }: {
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
          const bc = d.color ?? (overRef ? '#e53935' : barColor);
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
  refLbl: { fontSize: 9, color: '#e53935', fontWeight: '700', backgroundColor: 'transparent' },
});

interface ActivitySegment { label: string; count: number; color: string; icon: string; }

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
            <Text style={cs.legendTxt}>{seg.icon} {seg.label}</Text>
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
        const ok = d.hasData && d.pauze >= 45;
        const warn = d.hasData && d.pauze > 0 && d.pauze < 45;
        const noData = !d.hasData;
        return (
          <View key={i} style={ps.col}>
            <View style={[ps.dot, noData ? ps.dotNone : ok ? ps.dotOk : warn ? ps.dotWarn : ps.dotNone]}>
              {!noData && <Text style={ps.dotTxt}>{d.pauze}m</Text>}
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
  dotOk: { backgroundColor: '#43a047' },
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

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={cc.card}>
      <Text style={cc.title}>{title}</Text>
      {children}
    </View>
  );
}

const cc = StyleSheet.create({
  card: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14,
    marginBottom: 12,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  title: { fontSize: 13, fontWeight: '700', color: '#333', marginBottom: 10 },
});

const ACT_KEY_MAP: Record<string, number> = {
  'pick up': 0, 'drop off': 1, couple: 2, decouple: 3, start: 4, stop: 5,
};

// ── Main screen ───────────────────────────────────────────────────────────────
interface Props { refreshTrigger?: number; }

export default function StatisticsScreen({ refreshTrigger }: Props) {
  const { t } = useLang();
  const [period, setPeriod] = useState<Period>('week');
  const [forms, setForms] = useState<DagstaatForm[]>([]);

  useEffect(() => {
    getAllDagstaten().then(setForms);
  }, [refreshTrigger]);

  // Locale-aware helpers
  const dowLbl = (dateStr: string) => (t.dowLabels as unknown as string[])[new Date(dateStr).getDay()] ?? '?';

  const PERIODS_CFG = [
    { key: 'dag'   as Period, label: t.statsPeriodDay },
    { key: 'week'  as Period, label: t.statsPeriodWeek },
    { key: 'maand' as Period, label: t.statsPeriodMonth },
    { key: '3m'    as Period, label: t.statsPeriodQuarter },
  ];

  // Activity segments built with translated labels
  const BASE_ACT_SEGS: ActivitySegment[] = [
    { label: t.actPickUp,   count: 0, color: '#1565C0', icon: '📦' },
    { label: t.actDropOff,  count: 0, color: '#0288d1', icon: '🏁' },
    { label: t.actCouple,   count: 0, color: '#7b1fa2', icon: '🔗' },
    { label: t.actDecouple, count: 0, color: '#ad1457', icon: '⛓' },
    { label: t.actStart,    count: 0, color: '#43a047', icon: '▶️' },
    { label: t.actStop,     count: 0, color: '#e53935', icon: '⏹' },
  ];

  // ── Memoised data ──────────────────────────────────────────────────────────
  const { days7, weeks4, weeks13, today } = useMemo(() => {
    const raw7 = getLast7DaysRaw(forms);
    const days7 = raw7.map(d => ({ ...d, label: dowLbl(d.date) }));
    const weeks4 = getLastNWeeks(forms, 4);
    const weeks13 = getLastNWeeks(forms, 13);
    const today = forms.filter(f => isoToDateStr(f.datum) === todayStr());
    return { days7, weeks4, weeks13, today };
  }, [forms, t]); // eslint-disable-line react-hooks/exhaustive-deps

  // Activity segments for current period
  const actSegments = useMemo(() => {
    let relevantForms = forms;
    if (period === 'dag') {
      relevantForms = forms.filter(f => isoToDateStr(f.datum) === todayStr());
    } else if (period === 'week') {
      relevantForms = forms.filter(f => isoToDateStr(f.datum) >= addDays(todayStr(), -6));
    } else if (period === 'maand') {
      relevantForms = forms.filter(f => isoToDateStr(f.datum) >= addDays(todayStr(), -29));
    }
    const counts = countActivities(relevantForms);
    return BASE_ACT_SEGS.map((seg, i) => {
      const key = Object.keys(ACT_KEY_MAP).find(k => ACT_KEY_MAP[k] === i)!;
      return { ...seg, count: counts[key] || 0 };
    });
  }, [forms, period, t]); // eslint-disable-line react-hooks/exhaustive-deps

  // Bar chart data for selected period
  const kmData: BarData[] = useMemo(() => {
    if (period === 'dag') {
      return today.map(f => ({
        label: (f.rows.find(r => r.werkzaamheden === 'start')?.plaatsnaam || '—').slice(0, 5),
        value: computeKm(f),
      }));
    }
    if (period === 'week')  return days7.map(d => ({ label: d.label, value: d.km }));
    if (period === 'maand') return weeks4.map(w => ({ label: w.label, value: w.km }));
    return weeks13.map(w => ({ label: w.label, value: w.km }));
  }, [period, days7, weeks4, weeks13, today]);

  const hoursData: BarData[] = useMemo(() => {
    if (period === 'dag')   return today.map(f => ({ label: t.statsToday, value: computeHours(f) }));
    if (period === 'week')  return days7.map(d => ({ label: d.label, value: d.hours }));
    if (period === 'maand') return weeks4.map(w => ({ label: w.label, value: w.hours }));
    return weeks13.map(w => ({ label: w.label, value: w.hours }));
  }, [period, days7, weeks4, weeks13, today, t]);

  const dieselData: BarData[] = useMemo(() => {
    if (period === 'dag')   return today.map(f => ({ label: t.statsToday, value: computeDiesel(f) }));
    if (period === 'week')  return days7.map(d => ({ label: d.label, value: d.diesel }));
    if (period === 'maand') return weeks4.map(w => ({ label: w.label, value: w.diesel }));
    return weeks13.map(w => ({ label: w.label, value: w.diesel }));
  }, [period, days7, weeks4, weeks13, today, t]);

  const pauze7Days = useMemo(() => days7.map(d => ({
    label: d.label,
    pauze: d.pauze,
    hasData: d.trips > 0,
  })), [days7]);

  // Summary numbers
  const summary = useMemo(() => {
    let rf = forms;
    if (period === 'dag')   rf = forms.filter(f => isoToDateStr(f.datum) === todayStr());
    else if (period === 'week')  rf = forms.filter(f => isoToDateStr(f.datum) >= addDays(todayStr(), -6));
    else if (period === 'maand') rf = forms.filter(f => isoToDateStr(f.datum) >= addDays(todayStr(), -29));
    const totalKm    = rf.reduce((s, f) => s + computeKm(f), 0);
    const totalHours = rf.reduce((s, f) => s + computeHours(f), 0);
    const avgHours   = rf.length ? totalHours / rf.length : 0;
    const totalDiesel = rf.reduce((s, f) => s + computeDiesel(f), 0);
    return { totalKm, avgHours, totalDiesel, trips: rf.length };
  }, [forms, period]);

  const todayForm = forms.find(f => isoToDateStr(f.datum) === todayStr());

  if (forms.length === 0) {
    return (
      <View style={main.empty}>
        <Text style={main.emptyIcon}>📊</Text>
        <Text style={main.emptyTxt}>{t.statsNoDataTitle}</Text>
        <Text style={main.emptyHint}>{t.statsNoDataHint}</Text>
      </View>
    );
  }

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

      {/* Summary cards */}
      <View style={main.cards}>
        <StatCard icon="🛣" value={fmt(summary.totalKm)} unit="km" label={t.statsTotalKm} color="#1565C0" />
        <StatCard icon="⏱" value={fmt(summary.avgHours, 1)} unit={t.statsAvgHourUnit} label={t.statsWorkHours} color="#43a047" />
      </View>
      <View style={main.cards}>
        <StatCard icon="📋" value={String(summary.trips)} unit={t.historyRitten} label={t.statsDagstaten} color="#e65100" />
        <StatCard icon="⛽" value={fmt(summary.totalDiesel, 0)} unit="L" label="Diesel" color="#6a1b9a" />
      </View>

      {/* KM chart */}
      <ChartCard title={`${t.statsKmTitle}${period === 'dag' ? ` — ${t.statsToday}` : ''}`}>
        {kmData.every(d => d.value === 0)
          ? <Text style={main.noDataTxt}>{t.statsNoKmData}</Text>
          : <BarChart data={kmData} chartH={110} barColor="#1565C0" />
        }
      </ChartCard>

      {/* Hours chart */}
      <ChartCard title={`${t.statsHoursTitle}${period === 'dag' ? ` — ${t.statsToday}` : ''}`}>
        {hoursData.every(d => d.value === 0)
          ? <Text style={main.noDataTxt}>{t.statsNoHoursData}</Text>
          : <BarChart
              data={hoursData}
              chartH={110}
              barColor="#43a047"
              refLine={period !== 'dag' ? { value: 9, label: t.statsEuMaxLabel } : undefined}
            />
        }
        {period !== 'dag' && <Text style={main.chartNote}>{t.statsHoursNote}</Text>}
      </ChartCard>

      {/* Activities */}
      <ChartCard title={t.statsActivitiesTitle}>
        <ActivityBar segments={actSegments} noDataLabel={t.statsNoData} />
      </ChartCard>

      {/* Pauze compliance */}
      <ChartCard title={t.statsPauzeTitle}>
        <PauzeRow days={pauze7Days} />
        <Text style={main.chartNote}>{t.statsPauzeNote}</Text>
      </ChartCard>

      {/* Diesel chart */}
      {dieselData.some(d => d.value > 0) && (
        <ChartCard title={t.statsDieselTitle}>
          <BarChart data={dieselData} chartH={90} barColor="#6a1b9a" unit="L" />
        </ChartCard>
      )}

      {/* Today detail */}
      {period === 'dag' && todayForm && (
        <ChartCard title={t.statsTodayActionsTitle}>
          {todayForm.rows
            .filter(r => r.werkzaamheden)
            .sort((a, b) => (a.aankomsttijd || a.vertrektijd || '').localeCompare(b.aankomsttijd || b.vertrektijd || ''))
            .map((r) => (
              <View key={r.id} style={main.actRow}>
                <Text style={main.actTime}>{r.aankomsttijd || r.vertrektijd || '—'}</Text>
                <View style={main.actBody}>
                  <Text style={main.actAct}>{getActLabel(r.werkzaamheden, t).toUpperCase()}</Text>
                  {r.plaatsnaam ? <Text style={main.actPlace}>{r.plaatsnaam}</Text> : null}
                  {r.kmStand ? <Text style={main.actKm}>km {r.kmStand}</Text> : null}
                </View>
              </View>
            ))
          }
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
  switcher: { flexDirection: 'row', backgroundColor: '#e8eaf6', borderRadius: 12, padding: 3, marginBottom: 16, gap: 2 },
  switchBtn: { flex: 1, borderRadius: 10, paddingVertical: 8, alignItems: 'center' },
  switchBtnActive: { backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 3, elevation: 2 },
  switchTxt: { fontSize: 12, fontWeight: '600', color: '#888' },
  switchTxtActive: { color: '#1565C0' },
  cards: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  noDataTxt: { fontSize: 13, color: '#bbb', textAlign: 'center', paddingVertical: 20 },
  chartNote: { fontSize: 10, color: '#aaa', marginTop: 8, textAlign: 'center' },
  actRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  actTime: { fontSize: 13, fontWeight: '700', color: '#1565C0', width: 44 },
  actBody: { flex: 1 },
  actAct: { fontSize: 11, fontWeight: '800', color: '#333', letterSpacing: 0.5 },
  actPlace: { fontSize: 12, color: '#555', marginTop: 1 },
  actKm: { fontSize: 11, color: '#888', marginTop: 1 },
});
