# Playtime Alarm Implementation Plan

> **For agentic workers:** Use executing-plans and prove the checkboxes with tests.

**Goal:** Ring twice on Android, including with a locked screen.
**Architecture:** PlayTimeBank calculates absolute deadlines from the server session
and arms local native Android alarms. A dedicated playback service keeps the
morning alarm and its settings independent.
**Tech stack:** React, Capacitor, Android AlarmManager, offline Android TTS.
**Spec:** ../specs/2026-12-19-playtime-alarm.md

- [x] Add deadline tests for 20 and 60 minutes, missed warning, and invalid input.
- [x] Wire approved child start and successful early finish into native scheduling.
- [ ] Exercise the selector-to-ringing path on physical Android, with screen locked.
- [ ] Exercise early finish, denied Android permission, and morning/TV isolation.
