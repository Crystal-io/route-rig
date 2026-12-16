import { TripRow } from '../types';

// ─── Activity metadata ────────────────────────────────────────────────────────

export interface ActivityMeta {
  label: string;
  /** Emoji. Not set for load/unload — those are drawn, see ActivityIcon */
  icon?: string;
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
  load: {
    label: 'Load',
    borderColor: '#8d5f00', activeBg: '#8d5f00', activeText: '#fff',
    inactiveBg: '#fff8e1', inactiveText: '#8d5f00',
    timeType: 'vertrek',
  },
  unload: {
    label: 'Unload',
    borderColor: '#ad1457', activeBg: '#ad1457', activeText: '#fff',
    inactiveBg: '#fce4ec', inactiveText: '#ad1457',
    timeType: 'aankomst',
  },
};

/**
 * Display order for the 2-column activity grid: every row is a pair,
 * opening action on the left, closing action on the right.
 * Start/stop go last — they are used only once a day.
 */
export const ACTIVITY_ORDER = [
  'couple',  'decouple',
  'pick up', 'drop off',
  'load',    'unload',
  'start',   'stop',
] as const;

/** Activities that usually happen at the previous stop → pre-fill its location */
export function prefillsLocation(act: string): boolean {
  return act === 'couple' || act === 'pick up' || act === 'load';
}

/** Activities on the container already on the truck → pre-fill its number */
export function prefillsContainer(act: string): boolean {
  return act === 'drop off' || act === 'load' || act === 'unload';
}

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
    // km: shown whenever driver just drove to this location (all activities)
    odometer: has(...ACTIVITY_ORDER),
    // container: shown when a container is involved
    container: has('couple', 'decouple', 'pick up', 'drop off', 'load', 'unload'),
    // rit nr: shown for billable events
    tripNr: has('couple', 'pick up', 'drop off', 'load', 'unload'),
    break_: has('stop'),
    dagTotaal: has('stop'),
  };
}

// ─── Day state machine ────────────────────────────────────────────────────────

export type DayPhase =
  | 'not_started'   // before first Start
  | 'driving_solo'  // started, no trailer
  | 'coupled'       // trailer attached, no container picked up
  | 'picked_up'     // container on the trailer
  | 'loaded'        // cargo loaded, waiting to be unloaded
  | 'done';         // stopped for the day

export interface DayStateSummary {
  phase: DayPhase;
  /** Next logical activities to suggest */
  suggestions: string[];
  /** Container nr currently on the truck, for pre-filling drop off / load / unload */
  activeContainerNr?: string;
  /** Location of the last row, for pre-filling next row */
  lastLocation?: string;
}

export function computeDayState(rows: TripRow[]): DayStateSummary {
  let phase: DayPhase = 'not_started';
  let activeContainerNr: string | undefined;
  let lastLocation: string | undefined;
  // Was a container picked up? Decides where the day returns to after unloading
  let pickedUp = false;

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
          pickedUp = false;
          if (row.containerNr) activeContainerNr = row.containerNr;
          break;
        case 'pick up':
          phase = 'picked_up';
          pickedUp = true;
          if (row.containerNr) activeContainerNr = row.containerNr;
          break;
        case 'drop off':
          phase = 'coupled';
          pickedUp = false;
          activeContainerNr = undefined;
          break;
        case 'load':
          phase = 'loaded';
          if (row.containerNr) activeContainerNr = row.containerNr;
          break;
        case 'unload':
          // Only the cargo is gone — the container itself stays on the truck
          phase = pickedUp ? 'picked_up' : 'coupled';
          if (row.containerNr) activeContainerNr = row.containerNr;
          break;
        case 'decouple':
          phase = 'driving_solo';
          pickedUp = false;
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
    case 'coupled':      return ['pick up', 'load', 'decouple'];
    case 'picked_up':    return ['drop off', 'load', 'unload'];
    case 'loaded':       return ['unload', 'drop off'];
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
