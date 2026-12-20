---
name: fitness-ux
description: >-
  Audit and design workout UIs for real gym conditions: large one-handed touch
  targets, minimal taps to log sets/weight, offline-first resilience, and high
  contrast. Activate whenever creating or updating workout, routine, or mobile UI.
---

# Fitness UX Specialist (`fitness-ux`)

Ensure every screen in Agon works smoothly mid-workout inside a gym (sweaty hands, one-handed phone use, poor basement/gym signal).

## Checklist

1. **Tap targets & ergonomics:**
   - Primary actions (check set, `+15s`/`-15s` rest, finish workout) should be at least ~44px tall and reachable with one thumb in the lower/middle zone.
2. **Minimal friction to log:**
   - Pre-fill previous weights/reps, keep inputs numeric (`inputMode="decimal"` / `"numeric"`), and avoid extra confirmation modals on routine set logging (save confirmations for destructive actions like discarding a workout).
3. **Offline-first resilience:**
   - Never block logging, timers, or navigation on network calls; persist immediately to `localStorage` / `IndexedDB` and queue cloud sync.
4. **Glanceable contrast & hierarchy:**
   - High contrast in both light and dark themes, tabular numbers (`tabular-nums`) for timers/kg/reps, and clear visual feedback when a set or rest timer completes.
5. **Back-button safety:**
   - Wire modals and sub-views with `useHistoryLayer` so accidental hardware/swipe Back never loses an active workout.
