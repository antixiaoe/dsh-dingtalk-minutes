# Compatibility evidence

Checked on 2026-12-28 and 2026-12-29.

## Verified

- DeepSeek Harness `0.3.0-rc.5` on macOS.
- DeepSeek Harness `0.4.0-rc.1` on macOS with the 0.1.1 compatibility range.
- Node.js syntax checks for all Host, Client, storage, synchronization, and strict Remote modules.
- Twenty automated tests covering pagination, storage and reload, local organization, concurrent updates, ASR pagination, date-range filtering, generic and A1-series device details, audio range responses, content-type and empty-file rejection, allowlist handling, prototype-safety, strict Remote descriptor shape, and browser Remote request envelopes.
- Host plugin installed and active.
- Actual npm artifacts through `dsh-dingtalk-minutes-0.1.4.tgz` installed and activated successfully through the DSH plugin manager.
- `dingtalk_minutes` Agent tool registered and status/search operations exercised.
- Strict Host Remote descriptor registered (`remoteReady: true` in the status diagnostic).
- Client `main` and `sidebar.panellist` registrations active in the connected Web GUI.

## Not yet verified

- Real DingTalk organization authentication, permissions, and device SN behavior.
- Original audio download with an organization allowlist.
- Full ASR access using an operator UnionId.
- A1 Pro compatibility with the public `deviceType=A1` APIs.
- Assistant `openFileId` mapping for every recording source.
- Visual and keyboard operation through an actual rendered browser session; screen/accessibility permission was unavailable during development.
- Public npm registry download and installation before the first npm release; the local tarball installation is verified separately above.

The package declares `engines.dsh: ^0.3.0-rc.5 || ^0.4.0-rc.1` and Node.js 22 or newer. Compatibility with later DSH major versions must be tested before widening the range.
