import { DagstaatForm, TripRow } from '../types';

/** Calendar date on the driver's clock. `toISOString()` is UTC and gives the previous day around midnight. */
export function toDateStr(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function hasEvents(form: DagstaatForm): boolean {
  return form.rows.some(r => !!r.werkzaamheden?.trim());
}

/** Extract first/last valid km from rows for auto-fill */
export function extractKmFromRows(rows: TripRow[]): { begin: string; eind: string } {
  const valid = rows.filter(r => !!r.kmStand?.trim());
  if (valid.length === 0) return { begin: '', eind: '' };
  return { begin: valid[0].kmStand, eind: valid[valid.length - 1].kmStand };
}

// ─── One dagstaat per day ─────────────────────────────────────────────────────

/** Days that were saved as more than one dagstaat, oldest dagstaat first */
export function findDuplicateDays(forms: DagstaatForm[]): DagstaatForm[][] {
  const days = new Map<string, DagstaatForm[]>();
  for (const f of forms) {
    if (!f.datum) continue;
    days.set(f.datum, [...(days.get(f.datum) ?? []), f]);
  }
  return [...days.values()]
    .filter(day => day.length > 1)
    .map(day => day.sort((a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? '')));
}

/**
 * Collapses several dagstaten of one day into one. The result keeps the identity of `base`.
 * Events go in time order, fluids and toll are added up, remarks and license plates are all kept.
 */
export function mergeDagstaten(base: DagstaatForm, ...others: DagstaatForm[]): DagstaatForm {
  const all = [base, ...others];
  const values = (key: keyof DagstaatForm) =>
    all.map(f => String(f[key] ?? '').trim()).filter(Boolean);

  const rows = mergeRows(all.map(f => f.rows ?? []));
  const km = extractKmFromRows(rows);

  return {
    ...base,
    weekNr: values('weekNr')[0] ?? '',
    naam: values('naam').pop() ?? '',
    kenteken: joinKentekens(...values('kenteken')),
    onJaNee: all.some(f => f.onJaNee),
    dagtotaalMaut: addUp(values('dagtotaalMaut')),
    rows,
    beginstandKm: km.begin || (values('beginstandKm')[0] ?? ''),
    eindstandKm: km.eind || (values('eindstandKm').pop() ?? ''),
    aantalLitersDiesel: addUp(values('aantalLitersDiesel')),
    aantalLitersAdBleu: addUp(values('aantalLitersAdBleu')),
    aantalLitersMotorOlie: addUp(values('aantalLitersMotorOlie')),
    opmerkingen: joinLines(values('opmerkingen')),
    overigeOpmerkingen: joinLines(values('overigeOpmerkingen')),
    updatedAt: new Date().toISOString(),
  };
}

/** "12-ABC-3" + "12-ABC-3" → one plate, two different trucks → "12-ABC-3 / 45-DEF-6" */
export function joinKentekens(...plates: string[]): string {
  const seen = new Map<string, string>();
  for (const p of plates.flatMap(v => v.split(' / ')).map(v => v.trim()).filter(Boolean)) {
    const key = p.toUpperCase().replace(/[\s-]/g, '');
    if (!seen.has(key)) seen.set(key, p);
  }
  return [...seen.values()].join(' / ');
}

function joinLines(texts: string[]): string {
  return [...new Set(texts.flatMap(v => v.split('\n')).map(v => v.trim()).filter(Boolean))].join('\n');
}

function addUp(amounts: string[]): string {
  if (amounts.length < 2) return amounts[0] ?? '';
  const nums = amounts.map(v => Number(v.replace(',', '.')));
  if (nums.some(n => isNaN(n))) return amounts.join(' + ');
  return String(Math.round(nums.reduce((s, n) => s + n, 0) * 100) / 100);
}

const ROW_FIELDS: Exclude<keyof TripRow, 'id'>[] = [
  'werkzaamheden', 'plaatsnaam', 'kmStand', 'aankomsttijd', 'vertrektijd', 'dagTotaal',
  'genotenPauze', 'correctieCao', 'containerNr', 'ritNr',
];

function mergeRows(lists: TripRow[][]): TripRow[] {
  const ids = new Set<string>();
  const seen = new Set<string>();
  const result: { row: TripRow; time: number }[] = [];

  for (const list of lists) {
    const rows = list.filter(r => ROW_FIELDS.some(k => !!r[k]?.trim()));
    const times = rowTimes(rows);
    const added: string[] = [];

    rows.forEach((row, i) => {
      // The very same event (time included) entered on two cards is one event
      const content = row.aankomsttijd || row.vertrektijd
        ? JSON.stringify(ROW_FIELDS.map(k => (row[k] ?? '').trim()))
        : '';
      if (content && seen.has(content)) return;
      added.push(content);

      let id = row.id;
      for (let n = 2; ids.has(id); n++) id = `${row.id}-${n}`;
      ids.add(id);
      result.push({ row: { ...row, id }, time: times[i] });
    });
    added.forEach(c => seen.add(c));
  }

  return result.sort((a, b) => a.time - b.time).map(r => r.row);
}

const DAY_MIN = 24 * 60;

/**
 * Minutes since the start of the day. A shift that runs past midnight keeps counting (01:00 → 25:00),
 * a row without a time stays next to the row before it.
 */
function rowTimes(rows: TripRow[]): number[] {
  let last = 0;
  return rows.map(r => {
    const m = /^(\d{1,2}):(\d{2})/.exec(r.aankomsttijd || r.vertrektijd || '');
    if (m) {
      let min = Number(m[1]) * 60 + Number(m[2]);
      while (min < last - DAY_MIN / 2) min += DAY_MIN;
      last = min;
    }
    return last;
  });
}
