import { DagstaatForm } from '../types';
import { translations, getActLabel } from '../i18n/translations';

// The PDF is the official paper form handed to the employer's administration — it stays in Dutch
// no matter which language the driver's interface is set to.
const nl = translations.nl;

function escHtml(s: string | undefined | null): string {
  if (!s) return '';
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escLines(s: string | undefined | null): string {
  return escHtml(s).replace(/\n/g, '<br/>');
}

function totaalKm(form: DagstaatForm): string {
  const begin = parseFloat(form.beginstandKm) || 0;
  const eind = parseFloat(form.eindstandKm) || 0;
  const diff = eind - begin;
  return diff > 0 ? diff.toString() : '';
}

function werkzaamhedenLabel(raw: string): string {
  return raw
    ? raw.split(',').map(s => getActLabel(s.trim(), nl)).join(', ')
    : '';
}

export function buildPdfHtml(form: DagstaatForm): string {
  // Printed in the order the driver actually did them, like the paper form, not entry order
  // (an event added later via History, or moved by a date change, can be earlier in the day).
  const sortedRows = [...form.rows].sort((a, b) => {
    const ta = a.aankomsttijd || a.vertrektijd || '';
    const tb = b.aankomsttijd || b.vertrektijd || '';
    return ta.localeCompare(tb);
  });

  const rows = sortedRows.map(r => `
    <tr>
      <td>${escHtml(r.plaatsnaam)}</td>
      <td>${escHtml(r.kmStand)}</td>
      <td>${escHtml(r.aankomsttijd)}</td>
      <td>${escHtml(r.vertrektijd)}</td>
      <td>${escHtml(r.dagTotaal)}</td>
      <td>${escHtml(r.genotenPauze)}</td>
      <td>${escHtml(r.correctieCao)}</td>
      <td>${escHtml(r.containerNr)}</td>
      <td>${escHtml(r.ritNr)}</td>
      <td>${escHtml(werkzaamhedenLabel(r.werkzaamheden))}</td>
    </tr>`).join('');

  // pad to at least 10 rows so it looks like the paper form
  const extraRows = Math.max(0, 10 - form.rows.length);
  const emptyRows = Array(extraRows).fill(`
    <tr>
      <td>&nbsp;</td><td></td><td></td><td></td><td></td>
      <td></td><td></td><td></td><td></td><td></td>
    </tr>`).join('');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, sans-serif; font-size: 9px; padding: 10px; color: #000; }
  h2 { text-align: center; font-size: 13px; margin-bottom: 2px; }
  .company { text-align: center; font-size: 10px; font-weight: bold; margin-bottom: 8px; }
  .header-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; border: 1px solid #000; margin-bottom: 6px; }
  .header-grid .cell { border: 1px solid #000; padding: 3px 5px; }
  .label { font-weight: bold; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 6px; }
  th, td { border: 1px solid #000; padding: 2px 3px; text-align: left; vertical-align: top; }
  th { background: #eee; font-weight: bold; font-size: 8px; }
  td { font-size: 8.5px; min-height: 16px; }
  .footer-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0; border: 1px solid #000; margin-bottom: 6px; }
  .footer-grid .cell { border: 1px solid #000; padding: 3px 5px; }
  .remarks { border: 1px solid #000; padding: 4px; min-height: 30px; }
  .sig-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px; }
  .sig-box { border-top: 1px solid #000; padding-top: 3px; font-size: 8px; }
</style>
</head>
<body>
<div class="company">&#9135; CHATOS TRANSPORT</div>
<h2>Dagstaat container werkzaamheden</h2>

<div class="header-grid">
  <div class="cell"><span class="label">Datum:</span> ${escHtml(form.datum)}</div>
  <div class="cell"><span class="label">Kenteken:</span> ${escHtml(form.kenteken)}</div>
  <div class="cell"><span class="label">Week Nr:</span> ${escHtml(form.weekNr)}</div>
  <div class="cell"><span class="label">Naam:</span> ${escHtml(form.naam)}</div>
  <!-- Not collected from the driver (no UI field): left blank for the employer's administration -->
  <div class="cell"><span class="label">ON:</span> &nbsp;</div>
  <div class="cell"><span class="label">Dagtotaal Maut:</span> ${escHtml(form.dagtotaalMaut)}</div>
</div>

<table>
  <thead>
    <tr>
      <th>Plaatsnaam</th>
      <th>KM Stand</th>
      <th>Aankomst tijd</th>
      <th>Vertrek tijd</th>
      <th>Dag-totaal</th>
      <th>Genoten pauze</th>
      <th>Correctie toepassing Cao staffel</th>
      <th>Container NR</th>
      <th>Rit Nr</th>
      <th>Werkzaamheden</th>
    </tr>
  </thead>
  <tbody>
    ${rows}
    ${emptyRows}
  </tbody>
</table>

<div class="footer-grid">
  <div class="cell"><span class="label">Beginstand kilometers:</span> ${escHtml(form.beginstandKm)}</div>
  <div class="cell"><span class="label">Aantal liters diesel:</span> ${escHtml(form.aantalLitersDiesel)}</div>
  <div class="cell"><span class="label">Eindstand kilometers:</span> ${escHtml(form.eindstandKm)}</div>
  <div class="cell"><span class="label">Aantal liters ad bleu:</span> ${escHtml(form.aantalLitersAdBleu)}</div>
  <div class="cell"><span class="label">Totaal gereden kilometers:</span> ${totaalKm(form)}</div>
  <div class="cell"><span class="label">Aantal liters motor olie:</span> ${escHtml(form.aantalLitersMotorOlie)}</div>
</div>

<div class="footer-grid">
  <div class="cell"><span class="label">Opmerkingen werknemer:</span><br/>${escLines(form.opmerkingen)}</div>
  <div class="cell"><span class="label">Handtekening werknemer:</span><br/><br/><br/></div>
</div>

<div style="border:1px solid #000; padding:4px; margin-bottom:6px;">
  <span class="label">Totaal aantal uren (in te vullen door administratie/werkgever):</span> &nbsp;&nbsp;&nbsp;
  <span class="label">Betaalde uren:</span>
</div>

<div class="remarks">
  <span class="label">Overige correcties en opmerkingen:</span><br/>
  ${escLines(form.overigeOpmerkingen)}
</div>

<div class="sig-row">
  <div class="sig-box">Handtekening werknemer</div>
  <div class="sig-box">Handtekening werkgever: E. Chatojan</div>
</div>

</body>
</html>`;
}
