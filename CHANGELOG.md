# Changelog

## 0.1.5 — 2026-12-29

- Replace the native range dropdown with a right-aligned context-inspired calendar popover featuring month navigation, start/end selection, and range highlighting.

## 0.1.4 — 2026-12-29

- Show saved AppKey, SN, UnionId, and model in settings while never exposing AppSecret; preserve unsaved edits during background refreshes.
- Add context-inspired Today / 7-day / 30-day date-range filtering and an npm-backed update bubble shown only for newer releases.

## 0.1.3 — 2026-12-29

- Add auto-detect, A1, and A1 Pro model choices that can be saved independently of credential changes.
- Use the official A1-series enterprise device-detail endpoint for Pro diagnostics and display the returned `deviceModel` and binding status.
- Keep the documented `deviceType=A1` recording API behavior and omit union IDs from diagnostic results.

## 0.1.2 — 2026-12-29

- Add a dashboard **Check device** action and matching Agent `check-device` operation using the organization device-details API.
- Handle access tokens automatically and return only masked SN, device name, and bind timestamp; user IDs are not exposed.
- Add device API and Remote-envelope regression coverage.

## 0.1.1 — 2026-12-29

- Add verified support for DeepSeek Harness `0.4.0-rc.1` while retaining the tested `0.3.0-rc.5` range.
- Widen Cordis and Schemastery peer ranges for the current runtime; no plugin API migration was required by the installed 0.4 upgrade guides.

## 0.1.0 — 2026-12-28

Initial public-package candidate.

- DingTalk A1 recording reconciliation by SN with file-ID deduplication.
- Local audio, transcript summary, full ASR, AI summary, metadata, and search-index storage.
- Responsive categorized dashboard with search, pagination, detail tabs, local tags, and audio playback.
- Compact dsh-context-inspired visual system, host font inheritance, light/dark theme tokens, and container-aware responsive layouts.
- Strict browser Remote request envelopes and a regression test for dashboard status/list calls.
- Agent tool and strict Host Remote operations.
- Credential-store integration, authenticated audio route, bounded downloads, and graceful sync shutdown.
- English and Chinese documentation, market metadata, privacy notice, compatibility evidence, and publishing checklist.
