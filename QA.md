# QA Report: Ramadan Daily

- **Date:** 2026-12-14
- **Commit tested:** `319c67e` (`main`)
- **Build tested:** local production build (`next build` + `next start`), Node 22.21.1
- **Browser:** Chrome (headless), timezone Asia/Jakarta, simulated dates inside and outside Ramadan 2027
- **Verdict:** Core flows work. Fix the P1 items before the next Ramadan (the app's default start date is 2027-02-08), because they can lose user data or make the app unusable.

## 0. Implementation status (2026-12-14)

Phases 1 to 3 of the plan, plus ENH-02, ENH-07 and ENH-08, are implemented. Sections 1 to 4 describe the app **before** these changes.

| Item | Status |
| --- | --- |
| BUG-01 to BUG-20 | Fixed |
| ENH-01 Offline support and app icons | Done |
| ENH-02 Seasons and archive | Done |
| ENH-03 Progress so far | Done |
| ENH-04 Backup reminder | Done |
| ENH-05 Undo | Done; the offer ends when data changes again or the page reloads |
| ENH-06 First-run setup | Done |
| ENH-10 Browser tests and CI | Done; the GitHub Actions workflow has not run yet |
| ENH-07 Habit types and excused days | Done. Optional habits and excused days never lower the score; the reason for an excused day is not stored |
| ENH-08 Reminders and prayer times | Done. Times are calculated on the device (`adhan`, Kemenag angles); reminders are a calendar file (`.ics`) because push notifications need a server |
| ENH-09 Sync between devices | Not started; needs a backend, accounts and a privacy review |

Checks after the changes: lint, type check, 48 unit tests, 43 browser tests (Chrome, exported site under the GitHub Pages path) and `npm audit` (0 vulnerabilities) all pass. axe reports no violations on any page in either theme.

Prayer times were compared with published Jakarta schedules for three days of Ramadan 1447 H and differ by at most two minutes. Other cities were only checked for plausibility, so compare them with the Kemenag schedule before relying on them. Importing the `.ics` file into real calendar apps is untested.

The site is now a static export for GitHub Pages, which cannot send custom headers. For BUG-19 this means the content security policy is a meta tag, and `frame-ancestors`, `nosniff`, `Referrer-Policy` and `Permissions-Policy` are no longer set.

Section 6 still applies: other browsers, physical phones, screen readers and the deployed site are untested.

## 1. Summary

| Priority | Count | Meaning |
| --- | --- | --- |
| P1 High | 4 | Data loss, app unusable, or known vulnerability |
| P2 Medium | 9 | Wrong behaviour or accessibility failure with a workaround |
| P3 Low | 7 | Polish, edge cases, cleanup |

Top recommendations:

1. Protect user data: sync between tabs, validate stored and imported data, recover from storage failures.
2. Upgrade Next.js to a patched version.
3. Refresh the current day automatically at midnight.
4. Fix light-theme contrast.
5. Make the app properly installable and usable offline.

## 2. Test results

| Area | Result | Notes |
| --- | --- | --- |
| ESLint, TypeScript | Pass | No errors |
| Unit tests | Pass | 10/10, covering only `stats.ts` and `todayDay` |
| Production build | Pass with warning | The first run compiled, then exited 1 on a Next.js security notice; the retry exited 0 |
| Dependency audit | **Fail** | 9 vulnerabilities: 1 critical, 8 moderate (BUG-04) |
| Page load (`/`, `/today`, `/settings`) | Pass | 200, no console errors |
| Unknown URL | Pass | 404, but the page is the default English one |
| Tick habit, reload, dashboard totals | Pass | Data persists and percentages are correct |
| Day navigation | Pass | Stops at the last day; "Ke hari ini" works |
| 29-day month | Pass | Grid and last phase adjust to day 29 |
| Export, reset, import round trip | Pass | Data restored exactly |
| Import validation | **Fail** | Malformed files accepted (BUG-03) |
| Multiple tabs | **Fail** | Data overwritten (BUG-01) |
| Damaged or unavailable storage | **Fail** | App unusable (BUG-02) |
| Midnight rollover | **Fail** | Day does not update (BUG-05) |
| Theme persistence | Pass | Dark theme survives reload |
| Responsive (320, 375, 768, 1280 px) | Pass | No page overflow with normal habit names |
| Accessibility (axe) | **Fail** | Contrast failures, mainly in the light theme (BUG-08) |
| Offline reload | **Fail** | No offline support (ENH-01) |
| Performance (localhost, unthrottled) | Pass | Dashboard: 344 KB transferred, 260 KB of it JS; LCP 1.3 s; CLS 0.02 |

## 3. Defects

### P1 High

**BUG-01: A second open tab silently erases ticks**
- Steps: open `/today` in tabs A and B. Tick habits 1 and 2 in A, then habit 3 in B.
- Expected: all three ticks are saved.
- Actual: only habit 3 is saved. B never sees A's changes and overwrites them.
- Cause: the store in `src/store/useRamadanStore.ts` does not listen for `storage` events.
- Fix: call `useRamadanStore.persist.rehydrate()` when the `storage` event fires for `ramadan-daily:v1`.

**BUG-02: Damaged or blocked localStorage makes the app unusable**
- Invalid JSON in `ramadan-daily:v1`: stuck on "Memuat data…" forever, with no error.
- Stored data with `habits: null`: crash, "This page couldn't load".
- localStorage access blocked by the browser: the same crash, because `persist` is undefined in `src/hooks/useHydrated.ts`.
- Storage full: the tick appears on screen but is not saved, and the user is not told.
- Fix: validate data on load, fall back to in-memory storage, show a warning when saving fails, and add an `error.tsx` offering export and reset. Keep a copy of the damaged data before resetting.

**BUG-03: Import accepts malformed files and overwrites good data**
- `isRamadanData` does not check the contents of `checks`, the date, the year range, or ID uniqueness.
- `checks: {"a": 5}` or `{"a": {}}`: reports success, then ticking that habit throws and does nothing.
- `startDate: "kapan"`: reports success, then the app has no valid dates.
- Duplicate habit IDs: ticking one habit ticks both.
- Fix: validate every field strictly, reject with a clear Indonesian message, and offer an undo or automatic backup before overwriting. Reuse this validator for BUG-02.

**BUG-04: Dependencies have known vulnerabilities**
- `next` 16.4.4 has several moderate advisories (cache disclosure and poisoning, image optimization bypass, response injection). `npm audit` offers 16.5.1 as the fix.
- `cross-spawn` (critical, Windows command injection) and `minimatch` (moderate, via the ESLint toolchain) are transitive.
- Practical exposure looks limited: this is a static site with no login, API routes or `use cache` functions. The upgrade is still recommended.
- Fix: upgrade `next` and `eslint-config-next` together, run `npm audit fix`, then re-run the regression checks.

### P2 Medium

**BUG-05: The day does not change at midnight**
- Steps: open `/today` at 23:58 on day 8 and leave it open until 00:03.
- Actual: still shows day 8. The next tick is saved to day 8, then the page jumps to day 9, so the tick seems to disappear.
- Impact: likely for late-night Tahajud and Sahur use.
- Fix: recompute the day on a timer set for midnight and when the page becomes visible again.

**BUG-06: The year field is hard to edit**
- Clearing the field is impossible: the last digit stays. Deleting "2027" and typing "2028" saves `22028`. `-5` is also accepted.
- Fix: keep a draft value, then validate (for example 2020 to 2100) on blur. Better: derive the year from the start date.

**BUG-07: Returning users are left in last year's Ramadan**
- After Ramadan ends, `/today` shows day 1 of the old period with "Di luar periode Ramadan". Stored settings never advance.
- Starting a new season means changing the date (old ticks then appear in the new period) or resetting (history is lost).
- Fix: see ENH-02.

**BUG-08: Text contrast is below WCAG AA (4.5:1)**

| Element | Theme | Ratio |
| --- | --- | --- |
| Gold text on the green hero | Light | 2.42 |
| Muted text on the page background | Light | 4.10 |
| "Reset data" button | Dark | 3.48 |

- The large hero year also fails the lower 3:1 limit for large text.
- Unticked checkbox borders are about 1.3:1 on white (calculated; 3:1 is required).
- Fix: darken `--muted`, add a separate on-hero accent colour, strengthen the checkbox border, and use a lighter red in dark mode.

**BUG-09: Screen reader and keyboard gaps**
- The active navigation link has no `aria-current="page"`.
- The theme selector is a `radiogroup`, but arrow keys do nothing.
- The import result message is not announced (no `role="status"`).
- All "Naik", "Turun" and "Hapus" buttons have identical names; include the habit name.
- The new-habit field has only a placeholder, and the chart has no text summary.
- Text inputs remove the focus outline and only change the border colour.

**BUG-10: On mobile, the dashboard grid does not show today**
- At 375 px only about five days are visible and the grid always starts at day 1. On day 8, today's column is off screen.
- Fix: scroll to today's column on load.

**BUG-11: Future days can be ticked**
- On day 8, day 20 can be ticked and counts toward the totals. Future days look faded but are not disabled.
- Fix: disable them, or ask for confirmation.

**BUG-12: The streak disappears every morning**
- With seven completed days, no streak shows on day 8 until that day is ticked; it then shows 8.
- Fix: while today is unticked, show the streak up to yesterday.

**BUG-13: Habit names are not validated**
- Renaming to an empty string is saved, leaving a blank row. Duplicate names are allowed.
- An unbroken 300-character name makes `/today` 5104 px wide on a 1280 px screen.
- Fix: trim, reject empty names, limit the length (for example 60 characters), and add `break-words`.

### P3 Low

- **BUG-14: Wrong default start dates.** `defaultStartDate` uses UTC, so at 06:30 WIB on 2027-03-10 it still picks 2027, and by 07:30 it picks 2028. After early 2030 the built-in list ends and it falls back to 1 March, which is incorrect.
- **BUG-15: Mixed wording.** "Ramadhan" and "Ramadan", "Day 8" and "Hari ke-8", "Daily Habits" and "Daftar Habit". Choose one Indonesian vocabulary.
- **BUG-16: Same title on every page.** All pages use "Ramadan Daily".
- **BUG-17: Browser bar colour ignores the chosen theme.** `theme-color` follows the OS only.
- **BUG-18: The grid's top corner header cells are empty** (axe, minor).
- **BUG-19: No security headers are set in the app**, and `X-Powered-By` is exposed. Add `nosniff`, `Referrer-Policy`, frame protection and a CSP that allows the inline theme script. The hosted site was not checked.
- **BUG-20: Leftovers.** README is the template, five unused starter SVGs remain in `public/`, and the store's `setCheck` is unused.

## 4. Enhancement proposal

| ID | Proposal | Why | Effort |
| --- | --- | --- | --- |
| ENH-01 | Offline support, PNG icons (192, 512, maskable) and an Apple touch icon | The app opens at `/today` as an installed app but fails without a connection; the only manifest icon is an SVG | M |
| ENH-02 | Seasons: archive each Ramadan and start a new one, keeping habits | Solves BUG-07 and allows year-to-year comparison | L |
| ENH-03 | Progress so far, beside the full-month total | On day 8 a perfect user sees about 27%, which is discouraging | S |
| ENH-04 | Backup reminder and "last exported" date | Data exists in one browser only | S |
| ENH-05 | Undo after deleting a habit, resetting or importing | These are permanent today | M |
| ENH-06 | First-run setup: confirm the start date and choose habits | Official dates can differ by a day, and 17 default habits is a lot | M |
| ENH-07 | Habit types: daily, optional, numeric target (for example Tilawah pages), and excused days | Not every habit applies daily; excused days (illness, travel, menstruation) should not lower the score | L |
| ENH-08 | Reminders, and optional prayer, Imsak and Iftar times | Encourages daily use; needs location permission and a data source | L |
| ENH-09 | Optional sync between devices | Replaces manual export and import; needs a backend, accounts and a privacy review | XL |
| ENH-10 | Automated browser tests and CI | Current tests cover none of the defects above | M |

Effort: S = under a day, M = 1 to 3 days, L = about a week, XL = several weeks. These are rough estimates.

## 5. Suggested plan

1. **Protect data and security:** BUG-01 to BUG-04, plus regression tests for each.
2. **Ready for Ramadan 2027 (before 2027-02-08):** BUG-05 to BUG-13, ENH-01, ENH-03, ENH-04.
3. **Polish:** BUG-14 to BUG-20, ENH-05, ENH-06, ENH-10.
4. **Growth, after user feedback:** ENH-02 (needed before Ramadan 2028), ENH-07 to ENH-09.

Minimum regression tests: tick and reload, two tabs, damaged storage, invalid import, export and import round trip, midnight rollover, 29 and 30 days, and axe on every page in both themes.

## 6. Not tested

- Firefox, Safari and physical phones
- Real screen readers (only axe and code review)
- The deployed site, its headers and real network speed
- Accuracy of the built-in Ramadan dates against official announcements
