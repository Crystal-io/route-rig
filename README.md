# 🚛 Route Rig — Dagstaat Chatos

**Route Rig** is the working repository for **Dagstaat Chatos**, an offline-first mobile app that
replaces the paper daily work log ("dagstaat") used by container-truck drivers in the Dutch/Belgian
short-haul transport market. A driver logs every event of the day — start, coupling/decoupling a
trailer, picking up/dropping off a container, loading/unloading cargo, stop — straight from the
phone, and the app turns that into the same paper form the administration already expects, as a PDF,
ready to print or e-mail.

Built with **Expo / React Native**. Bilingual (NL/EN) from the ground up. No backend, no account,
no network dependency for day-to-day use — everything lives on the driver's phone.

> Looking for what the app actually does, screen by screen? See
> **[docs/SCENARIOS.md](docs/SCENARIOS.md)** — every implemented use case, in detail.
> For where the product is headed, see **[docs/ROADMAP.md](docs/ROADMAP.md)**.

---

## What it does

- **One tap to log an event.** Eight paired activities (Start/Stop, Couple/Decouple, Pick up/Drop off,
  Load/Unload) with a 2-column grid; the app suggests the next logical one from the day's state and
  pre-fills location, container number and odometer where it can.
- **One dagstaat per day, always.** The app tracks a day-state machine (not started → driving →
  coupled → container picked up → loaded → done) and enforces that a day starts with Start and ends
  with Stop. Two logs for the same day are merged automatically, never duplicated.
- **Built for the cab, not a desk.** Large tap targets, a time picker that defaults to "now" in one
  tap, a location autocomplete fed by the driver's own history, odometer sanity checks (negative or
  >500 km jumps are flagged, not blocked).
- **PDF + e-mail, on demand.** Generates the exact paper form layout (header grid, 10+ row table,
  footer totals, signature lines) and can share it or e-mail it straight to the office — always in
  Dutch, since that's the administration's own document, regardless of the driver's chosen UI language.
- **Statistics that matter to a driver.** Km, hours, activity breakdown, and EU driving-time break
  compliance (45 min / day), by day / week / month / quarter.
- **Fully bilingual.** Every user-visible string goes through a single localization layer
  (`src/i18n/translations.ts`); NL and EN are kept in lock-step, switchable with one tap.
- **Offline-first, OTA-updatable.** SQLite + AsyncStorage for local data; EAS Update ships bug fixes
  without an app-store review.

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Expo SDK 58, React Native 0.88, React 19 |
| Navigation | A manual 4-tab switch in `App.tsx` (no router — the app is one screen deep) |
| Local storage | `expo-sqlite` (saved daily logs) + `AsyncStorage` (draft, profile, language) |
| PDF | `expo-print` (HTML → PDF) + `expo-sharing` / `expo-mail-composer` |
| OTA updates | `expo-updates` / EAS Update |
| Language | TypeScript throughout |

## Project structure

```
App.tsx                   Tab shell, language toggle, OTA update banner
src/
  screens/                FormScreen (today), HistoryScreen, StatisticsScreen, SettingsScreen
  components/             NewEventForm, TripRowCard, EventSummaryCard, and the field widgets
                           (TimePicker, LocationInput, OdometerInput, BreakPicker, ActivityIcon)
  i18n/                    translations.ts (nl/en), LanguageContext
  storage/                 db.ts (SQLite), draft.ts, profile.ts (AsyncStorage)
  utils/                   dayState.ts (activity rules + day-state machine), dayForm.ts (merge logic)
  pdf/                     template.ts — builds the printable Dutch paper-form HTML
  types/                   shared TypeScript types
docs/
  SCENARIOS.md             every implemented use case, described from the driver's point of view
  ROADMAP.md               scaling and product-direction ideas
scripts/
  generate-icon.js         one-off helper that prints the app icon as SVG
```

## Getting started

```bash
npm install
npx expo start
```

Then open it in Expo Go, or build a development client (`npx expo run:ios` / `run:android`) once you
add a library with native code.

Useful commands:

```bash
npx expo install <package>  # always use this instead of npm/yarn add — resolves SDK-compatible versions
npx expo lint                # ESLint
npx tsc --noEmit             # type-check
npx expo-doctor              # diagnose dependency/config issues
```

EAS (cloud builds, OTA updates):

```bash
npx eas-cli@latest build --profile preview
npx eas-cli@latest update --channel preview --message "..."
```

## Localization

Every user-visible string goes through `useLang()` / `t.*` from `src/i18n/translations.ts`, with both
`nl` and `en` keys added together. Activity names always go through `getActLabel(act, t)`. This is a
hard rule for this project — see `AGENTS.md` for the full checklist before adding any new screen or
field.

## Data & privacy

Everything stays on the driver's device: SQLite for saved daily logs, AsyncStorage for the draft,
driver profile, and language choice. Nothing is sent anywhere except the PDF the driver explicitly
shares or e-mails. There is no backend, no account system, and no analytics in the app today — see
[docs/ROADMAP.md](docs/ROADMAP.md) for where that might change as the app grows beyond a single driver.

## License

Proprietary — see [LICENSE](LICENSE). All rights reserved.
