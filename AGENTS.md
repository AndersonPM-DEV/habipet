# AGENTS.md

HabiPet is a zero-dependency static habit tracker + virtual pet in this directory (`index.html`, `styles.css`, `app.js`). There is no package manager, build step, bundler, test suite, or CI. It is a git repository tracked on GitHub (`AndersonPM-DEV/habipet`, branch `main`); keep the working tree clean and commit doc/code changes together. Keep it dependency-free unless explicitly asked otherwise.

## Run and verify

- Serve from this directory: `python3 -m http.server 8000`, then open `http://localhost:8000`.
- `index.html` also opens via `file://`, but use HTTP for consistent `localStorage` and notification behavior.
- `node`/`npm` are not installed on this machine. Do not add or assume Node-based tooling (`npm test`, `node --check`, etc.).
- No test suite or test files exist in the repo. For headless checks use a fresh Chrome profile so you do not reuse real app state:
  `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --user-data-dir=<fresh-temp-dir> --virtual-time-budget=4000 --dump-dom http://localhost:8000/`
- Delete any temporary test pages when done.

## Architecture and invariants

- `app.js` is one IIFE loaded with a plain `<script>` (not `type="module"`) at the end of `index.html`. Keep classic-script compatibility so `file://` works.
- All runtime state lives in the mutable `state` object. Persist via `saveState()` to `localStorage["habipet.v1"]`; load through `normalizeState()`, the only migration/sanitization layer. It caps habits at 3 and fills defaults.
- `render()` rebuilds sections through `innerHTML` (`renderPet`, `renderHabits`, `renderMetrics`, ...). New clicks/actions belong in the document-level `data-action` switch in `handleAction`; do not attach listeners to nodes that get re-rendered.
- Any user-controlled string inserted via `innerHTML` must pass through `esc()`.
- Day keys use local-time `YYYY-MM-DD` from `isoDate()`. Never switch to `toISOString()` (UTC off-by-one for some timezones). Weeks start on Monday.
- Scoring: completed weeks use `fullGoalForWeek`; the current week uses pace-scaled `effectiveGoalForWeek` (elapsed days) so the pet can be healthy midweek. Pet bands are `>=80%` happy, `>=50%` care, `>=30%` sick, else urgent. The 3-habit cap is intentional.
- The pet is inline SVG in `index.html`; mood is driven by `data-mood` plus CSS display rules for eye/mouth groups. Adding a mood requires coordinated changes in `BANDS`, `ariaMood`, the SVG groups, and `styles.css`.
- Past weeks are read-only for day toggles. `viewWeekStart` is in-memory and resets to the current week on reload. Editing/deleting habits is still allowed while viewing a past week.
- `viewMode` (`'week'` | `'month'`) and `viewMonthStart` are in-memory. `renderMetrics` toggles `#week-metrics` / `#month-metrics`; monthly rendering lives in `renderMonthMetrics`, `renderMonthCalendar`, `renderMonthChart`, and `renderMonthBreakdown`. Switching to month resets `viewWeekStart` to the current week, and the pet stays tied to the current week.
- Monthly scoring (`computeMonthStats`) uses only active days up to today for the current month: daily habits = 1 per active day, weekly habits = `target × activeDays / 7` (decimals are kept internally and formatted with `formatGoal`). The month calendar visualizes activity volume, not compliance. `historyMonths(6)` feeds the monthly chart.
- Notifications use the browser `Notification` API and are checked every 30s only while the tab is open (`reminderTick`). There is no service worker or push backend; keep docs and UI honest about that. `getNotificationState()` distinguishes unsupported / denied / granted / insecure / file / default, and the settings UI disables reminders when notifications cannot work. Permission is only reliable on `localhost` or HTTPS.
- First load with no storage seeds 3 demo habits and 4 prior weeks via `buildSeedState()`. "Borrar datos" persists an empty state, so seeding only happens in a truly fresh browser.
- UI copy is Spanish; code identifiers and comments are English.

## Styling conventions

- Design tokens live in `:root`; mood colors use `.pet-stage[data-mood]` and `.pet-card[data-mood]`.
- `styles.css` is a single file organized by section comments, with responsive breakpoints at 980px, 720px, and 380px.
- Google Fonts is optional progressive enhancement; the UI must keep working with the system-font fallback.
