# Lakshay’s LiftLog

A private Expo Router app for Android and iOS. This directory has its own lockfile, routes and build configuration. The Next.js app above it remains independent.

## First use on Android

1. Open the internal APK link supplied with the build on your Android phone. Download it and open the file. If Android asks, allow this browser or file manager to install the APK, then turn that permission back off after installation.
2. Open LiftLog online. Enter the exact address authorized on the dedicated Supabase project and choose a strong password. Tap **First device · Set up private access** once.
3. Confirm the Supabase email and return to LiftLog. Tap **Sign in** with the same credentials. If a confirmation link ends at an unavailable local address, try signing in after verification. Future devices only need **Sign in**.
4. Use **Add Exercise** on Home. Pick an exercise and enter actual weights and reps. Tap the set number to mark a warm-up. Tap **Save Record**. Once you return to Home the change is on disk. Check Settings for cloud status.

A saved record is one exercise on one local calendar date. Add extra sets to the same record. The calendar opens earlier dates. The calendar icon opens monthly history. Tap an exercise card to manage sets, notes and history. Complete edits to an existing record auto-save on leaving the editor. Use Save Record to commit a new record or move a record to another date. Incomplete inputs stay in a local draft.

## Daily use

- The center + opens shortcuts. Routines load planned exercises for the selected day. Faint targets never count as records. Clearing a plan keeps saved records.
- Workout 1 and Workout 2 alternate on Monday, Wednesday and Friday, anchored to Monday 28 December 2026. Programs can change those days. Set routine targets as comma-separated values, for example `8, 6, 4`, `6-8, 6-8`, or `max, max`. Change the number of entries to change the set count.
- In Library, tap a name to log or load, the pencil to edit and a star to favorite. Archive a lift to hide it without losing history. Create a separate exercise when equipment or loading changes.
- Stats uses saved working sets only. Tap a chart to inspect a point. Pin the exercise to keep a shortcut in Exercise Progress. A streak counts consecutive Sunday-to-Saturday weeks with at least one training day. An unfinished current week leaves the preceding streak intact.
- A record in the dashboard count means beating the previous heaviest load, highest unweighted rep count or lowest assistance for that variation. A first observation establishes a baseline. The exercise detail also shows the best reps at each load, estimated 1RM and volume.
- Weight is stored in kg. Per-dumbbell display divides the combined stored load by two. Weighted bodyweight volume uses added load. Assistance and unweighted bodyweight contribute reps and sets but no external-load volume. Group totals include both primary and secondary muscles and should not be added together.
- Progression uses previous corresponding working sets, prioritizes reps and suggests an increment when all reach the upper bound. Four comparable records without improvement in sets, volume or estimated strength trigger a plateau note. Suggestions never change saved data.
- The plate calculator takes a list of pairs. Enter each pair once. Repeat a size if you own several pairs. It finds a balanced combination at or below the requested load.

## Offline use and recovery

Initial sign-in, cloud sync and new-device restore need internet. Saved sessions use Expo SecureStore. AsyncStorage holds the owner-scoped logbook, plans, drafts and write queue in the app sandbox. Workout cache and exported files are not separately encrypted. Protect the phone with its device lock.

The cache publishes a new pointer only after all chunks and the pending mutation have been written. UUIDs and revision tokens make retries idempotent. Each batch is a single PostgreSQL transaction. Reconnection, foregrounding, saving and **Sync now** trigger sync. A revision match avoids downloading history again. A different device revision pauses pending writes. Export the local JSON before choosing **Keep device copy** or **Keep cloud copy**. This choice resolves the entire logbook. Do not uninstall, clear app data or change phones with unsynced changes.

## Move records from the web app

Export CSV in the original web app’s Settings. On mobile open **Settings → Export, import & restore → Choose CSV or JSON**. Select the original locale's day/month order and dumbbell convention. Check the preview. The importer accepts the legacy Set No., Weight (kg), Reps, Exercise Notes and Body Weight (kg) headers. A body-only date never becomes a training day. Skipped columns, duplicate sets and validation conflicts are reported. Fix conflicts in a copy of the CSV before importing. The web export cannot identify variations if equipment is missing, so ambiguous matches require clarification in the file.

JSON is the full saved-data backup. CSV is for record interchange. Restoring JSON requires explicit confirmation, replaces saved data and clears device plans and drafts. Export first. No credential, access token or device draft is included in either export.

## Develop locally

Use Node 22 LTS and npm. Run from this directory.

```sh
npm ci
npm run typecheck
npm test
npx expo start
```

Copy `.env.example` to `.env.local`. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY using the dedicated project's Connect dialog. Only a publishable key belongs in the app. Do not use service-role credentials. Use a development device compatible with SDK 54, or use `npm run android` with the Android SDK and JDK or `npm run ios` on macOS with Xcode. For an installed APK, a development server is unnecessary.

### Supabase setup for a fresh deployment

The connected LiftLog project already has both migrations and the private owner allowlist. Do not repeat provisioning there.

1. Use an empty dedicated project with email/password and email confirmation enabled. Apply both files in `supabase/migrations` in timestamp order, for example with the Supabase CLI linked to that project.
2. In its privileged SQL editor, run `insert into lift_private.owner(email) values (lower('your-address@example.org'));` once, replacing the example privately. Never commit the owner's email. Until this row exists registration fails closed.
3. The registration trigger rejects any other address. The verified owner transition binds one Auth UUID and inserts the exercise catalog, preferences and templates once. The Auth signup switch must allow this initial verified account. After verification, turn off **Allow new users to sign up** in Authentication settings for an additional dashboard-level block. The database guard remains in force either way. Alternatively create the matching confirmed account in Auth administration before disabling signups and use Sign in.
4. Supabase’s default mail service [only delivers to project team addresses](https://supabase.com/docs/guides/auth/auth-smtp). If verification mail is rejected, the project administrator can create the pre-authorized account directly in Auth → Users with Auto Confirm enabled and a password selected privately by the owner. Use **Sign in**. No external mail provider is necessary for this path.
5. The private owner table intentionally has RLS with no direct client policies. Both public RPCs use invoker privileges. Only the verified UUID may access personal rows. Client writes must use the sync RPC to advance the revision. Regenerate `src/types/database.ts` after schema changes with Supabase type generation.

## Release builds

This checkout is linked to the owner's Expo project. EAS production variables supply the same two public client values. Keep the original Android signing key for updates. Increase the platform build number before store releases. From this directory, using the Expo account that owns the project, choose the appropriate command.

```sh
npx eas-cli build --platform android --profile apk
npx eas-cli build --platform android --profile production
npx eas-cli build --platform ios --profile production
npx eas-cli build --platform ios --profile simulator
```

The APK is for direct Android installation. The production Android profile emits an AAB for distribution through a store. The iPhone build requires Apple Developer signing and provisioning. A simulator build cannot be installed on an iPhone. No store submission is configured.

See [verification](VERIFICATION.md) for test coverage and device checks.
