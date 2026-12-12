import { TripRow } from '../types';

// ─── Activity metadata ────────────────────────────────────────────────────────

export interface ActivityMeta {
  label: string;
  icon: string;
  borderColor: string;
  activeBg: string;
  activeText: string;
  inactiveBg: string;
  inactiveText: string;
  /** Which time column does this activity fill on the paper form? */
  timeType: 'aankomst' | 'vertrek';
}

export const ACTIVITY_META: Record<string, ActivityMeta> = {
  start: {
    label: 'Start',   icon: '▶️',
    borderColor: '#43a047', activeBg: '#2e7d32', activeText: '#fff',
    inactiveBg: '#f1faf4', inactiveText: '#2e7d32',
    timeType: 'aankomst',
  },
  stop: {
    label: 'Stop',    icon: '⏹️',
    borderColor: '#e53935', activeBg: '#c62828', activeText: '#fff',
    inactiveBg: '#fff5f5', inactiveText: '#c62828',
    timeType: 'aankomst', // driver arrives at end location → aankomsttijd
  },
  couple: {
    label: 'Couple',  icon: '🔗',
    borderColor: '#1565C0', activeBg: '#1565C0', activeText: '#fff',
    inactiveBg: '#e3f2fd', inactiveText: '#1565C0',
    timeType: 'vertrek',
  },
  decouple: {
    label: 'Decouple', icon: '⛓️',
    borderColor: '#6a1b9a', activeBg: '#6a1b9a', activeText: '#fff',
    inactiveBg: '#f3e5f5', inactiveText: '#6a1b9a',
    timeType: 'aankomst',
  },
  'pick up': {
    label: 'Pick up', icon: '📦',
    borderColor: '#e65100', activeBg: '#e65100', activeText: '#fff',
    inactiveBg: '#fff3e0', inactiveText: '#e65100',
    timeType: 'vertrek',
  },
  'drop off': {
    label: 'Drop off', icon: '🏁',
    borderColor: '#00695c', activeBg: '#00695c', activeText: '#fff',
    inactiveBg: '#e0f2f1', inactiveText: '#00695c',
    timeType: 'aankomst',
  },
};

// ─── Field visibility ─────────────────────────────────────────────────────────

export interface FieldVisibility {
  /** aankomst = arrival time, vertrek = departure time, both = show both */
  timeType: 'aankomst' | 'vertrek' | 'both';
  odometer: boolean;   // km stand
  container: boolean;  // container nr
  tripNr: boolean;     // rit nr
  break_: boolean;     // genoten pauze
  dagTotaal: boolean;  // auto calculated total
}

export function getFieldVisibility(werkzaamheden: string): FieldVisibility {
  const acts = werkzaamheden
    ? werkzaamheden.split(',').map(s => s.trim()).filter(Boolean)
    : [];

  if (acts.length === 0) {
    return { timeType: 'both', odometer: true, container: true, tripNr: true, break_: true, dagTotaal: true };
  }

  const has = (...a: string[]) => a.some(x => acts.includes(x));
  const primary = acts[0];
  const meta = ACTIVITY_META[primary];

  return {
    timeType: meta?.timeType ?? 'both',
    // km: shown whenever driver just drove to this location (all 6 activities)
    odometer: has('start', 'stop', 'couple', 'decouple', 'pick up', 'drop off'),
    // container: shown when a container is involved
    container: has('couple', 'pick up', 'drop off', 'decouple'),
    // rit nr: shown for billable events
    tripNr: has('couple', 'pick up', 'drop off'),
    break_: has('stop'),
    dagTotaal: has('stop'),
  };
}

// ─── Day state machine ────────────────────────────────────────────────────────

export type DayPhase =
  | 'not_started'   // before first Start
  | 'driving_solo'  // started, no trailer
  | 'coupled'       // trailer attached, no cargo
  | 'loaded'        // trailer with cargo
  | 'done';         // stopped for the day

export interface DayStateSummary {
  phase: DayPhase;
  /** Next logical activities to suggest */
  suggestions: string[];
  /** Container nr currently on the truck, for pre-filling drop off */
  activeContainerNr?: string;
  /** Location of the last row, for pre-filling next row */
  lastLocation?: string;
}

export function computeDayState(rows: TripRow[]): DayStateSummary {
  let phase: DayPhase = 'not_started';
  let activeContainerNr: string | undefined;
  let lastLocation: string | undefined;

  for (const row of rows) {
    if (row.plaatsnaam) lastLocation = row.plaatsnaam;
    const acts = row.werkzaamheden
      ? row.werkzaamheden.split(',').map(s => s.trim()).filter(Boolean)
      : [];
    for (const a of acts) {
      switch (a) {
        case 'start':    phase = 'driving_solo'; break;
        case 'couple':
          phase = 'coupled';
          if (row.containerNr) activeContainerNr = row.containerNr;
          break;
        case 'pick up':
          phase = 'loaded';
          if (row.containerNr) activeContainerNr = row.containerNr;
          break;
        case 'drop off':
          phase = 'coupled';
          activeContainerNr = undefined;
          break;
        case 'decouple':
          phase = 'driving_solo';
          activeContainerNr = undefined;
          break;
        case 'stop':     phase = 'done'; break;
      }
    }
  }

  return { phase, suggestions: getSuggestions(phase), activeContainerNr, lastLocation };
}

function getSuggestions(phase: DayPhase): string[] {
  switch (phase) {
    case 'not_started':  return ['start'];
    case 'driving_solo': return ['couple', 'stop'];
    case 'coupled':      return ['pick up', 'decouple'];
    case 'loaded':       return ['drop off'];
    case 'done':         return [];
  }
}

// ─── Helper: find the last filled km before a given row index ─────────────────

export function findPreviousKm(rows: TripRow[], currentIndex: number): string | undefined {
  for (let i = currentIndex - 1; i >= 0; i--) {
    if (rows[i].kmStand) return rows[i].kmStand;
  }
  return undefined;
}
