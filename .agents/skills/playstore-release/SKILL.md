---
name: playstore-release
description: >-
  Pre-release checklist for Google Play Store and monetization: app version,
  signed .aab build, minimal Android permissions, privacy policy & account
  deletion compliance, Play Billing / restore flow, and crash-risk checks.
---

# Play Store & Monetization Release (`playstore-release`)

Run a thorough release readiness audit before building a signed `.aab` or shipping subscription/paywall changes to Google Play.

## Checklist

1. **Versioning & Identifiers:**
   - Check `capacitor.config.ts` (`appId: com.agonlift.app`) and `android/app/build.gradle` (`versionCode` incremented, `versionName` updated).
2. **Signed `.aab` & Keystore Security:**
   - Confirm `.github/workflows/android-build.yml` `release-aab` uses GitHub Secrets (`ANDROID_KEYSTORE_BASE64`, passwords, alias) and no `.jks` / keystore is committed to Git.
3. **Permissions & Manifest:**
   - Audit `android/app/src/main/AndroidManifest.xml` — only necessary permissions (`INTERNET`, notifications if used), no unused sensitive permissions.
4. **Google Play Data Safety & Legal:**
   - Verify `/privacidade` and `/excluir-conta` (`LegalPages.tsx`) match actual data collection and `AgonStorageService.deleteCurrentAccountAsync()` + Supabase `delete_user_account()` RPC still work.
5. **Monetization / Google Play Billing (when applicable):**
   - Verify purchase flow, entitlement verification, **Restore Purchases** button, offline grace handling, and graceful fallback when billing is unavailable.
6. **Crash & Offline Smoke Check:**
   - Run `npm run lint`, `npm test`, `npm run build`, and `npx cap sync android` cleanly before tagging `v*`.
