export type Werkzaamheden =
  | 'start'
  | 'stop'
  | 'couple'
  | 'decouple'
  | 'pick up'
  | 'drop off'
  | 'load'
  | 'unload'
  | 'other';

export interface TripRow {
  id: string;
  plaatsnaam: string;
  kmStand: string;
  aankomsttijd: string;
  vertrektijd: string;
  dagTotaal: string;
  genotenPauze: string;
  correctieCao: string;
  containerNr: string;
  ritNr: string;
  werkzaamheden: string; // comma-separated for multi-select
}

export interface DagstaatForm {
  id: string;
  datum: string;
  kenteken: string;
  weekNr: string;
  naam: string;
  onJaNee: boolean;
  dagtotaalMaut: string;
  rows: TripRow[];
  beginstandKm: string;
  eindstandKm: string;
  aantalLitersDiesel: string;
  aantalLitersAdBleu: string;
  aantalLitersMotorOlie: string;
  opmerkingen: string;
  overigeOpmerkingen: string;
  createdAt: string;
  updatedAt: string;
}

export interface DriverProfile {
  naam: string;
  kenteken: string;
  emailTo: string; // fixed recipient email
}
