# Verification report · 27 December 2026

## Checked

| Check | Result |
| --- | --- |
| Repository | Native work isolated on `feature/mobile-liftlog` from `1620bbb`. Original web source and Prisma models preserved. Root TypeScript and ESLint exclude the separate mobile workspace. |
| Static checks | TypeScript strict compilation passed, including unused parameters and locals. Expo SDK dependency check passed. Expo Doctor passed 18 of 18 checks. |
| Automated tests | All 9 test groups passed under Node 22. The suite runs against the actual migrations with PGlite and a minimal Auth fixture. |
| Native bundling | Android and iOS production Hermes exports completed. |
| Android prebuild | Expo produced the native project for `com.lakshaydhiman.liftlog`. The generated manifest removes audio recording, audio settings, notification, overlay, vibration and broad storage permissions. |
| Supabase | Dedicated Mumbai project provisioned. Both migrations applied. Eight RLS-protected public tables, eight owner policies, one private allowlist entry. Anonymous access to the read and write functions is denied. The Auth endpoint reports email enabled and confirmation required. |
| Live data | No verified owner, exercise logs, set logs or weigh-ins at verification time. No personal CSV was imported. |
| Advisors | Private owner table intentionally has no client policies. Unused index notices are expected on the new database. |

## Android artifact

EAS completed the internal APK profile from `dd69392`. The downloaded artifact contains the Android manifest, DEX bytecode, packaged Hermes bundle, arm64 Hermes runtime, project URL and public Supabase configuration. Android's apksig verifier reported a valid v2 signature and one signer. The file is 82,693,164 bytes.

SHA-256 is `a1f6b80dfafe6d2ac0bc45854aa8b0033809d48ded236b6ecf2d8ae4c6534b76`.

The subsequent source cleanup removed unused imports and enabled stricter compiler diagnostics. Tests, docs and the verification report were expanded. Android and iOS bundle exports and the automated suite passed again. No AAB or iPhone installer was generated.

## Automated coverage

- Seed shape, program alternation, custom routines, empty history, both workout set and repetition totals.
- Custom exercises, empty/incomplete rows, warm-ups, decimal conversion, per-dumbbell precision, bodyweight and assistance.
- Epley, percentage change, working volume, bounded balanced plate selection, double progression and plateau detection.
- Historical dates, editing, set removal, deletion, PB recalculation, exercise history and weekly streaks.
- Quoted web CSV, locale selection, skipped columns, conflicts, duplicate prevention, body-only dates, JSON validation and restoration.
- Simulated process restart, interrupted disk writes, durable queue replay, stale revision conflicts and lost-response retries.
- PostgreSQL trigger registration, unverified account denial, RLS, seeded data, multi-set insert and edit replay after reconnect, body-weight persistence, rollback on invalid data, deletion and readback.

## Verification boundary

The live account still requires the owner's private password and email verification. The PostgreSQL integration test uses a disposable database. The restart test reconstructs the storage adapter against a persistent test map. Neither test proves device behavior. No physical Android or iOS device, local Android SDK or Apple signing identity was available for device testing. An iOS bundle alone is insufficient for iPhone installation.

## On-device acceptance checks

1. Verify the approved address and sign in. Check the starter routines and the empty calendar before the first real entry.
2. With music playing in another app, save a real exercise. Confirm uninterrupted playback, keyboard focus, touch targets and the absence of media or notification prompts.
3. In airplane mode edit a previous entry, save, force-close and reopen. Confirm the local values and pending count. Reconnect, then verify a zero pending count and the same result on a second device.
4. Confirm a warm-up alone does not mark a training day. Open a plan, leave suggestions blank and check totals. Test graph tooltips after real records exist.
5. Export JSON before any restore or conflict test. Test destructive operations only with a disposable project or a verified backup.
