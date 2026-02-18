# iOS Build Checklist — Tend

Everything that needs to be done so the app can be **built for iOS** and distributed as a **beta**. Split into: **code/config (agent or you)** and **accounts/setup (you, the human)**.

**Already done in repo:** `app.config.js` has an `ios` block with `bundleIdentifier: "com.rickysan.tend"`, and `eas.json` has `ios: {}` in development, preview, and production build profiles (and in submit production). You can run `eas build --platform ios --profile preview` once Apple setup below is complete.

---

## 1. Code and configuration (repo changes)

### 1.1 App config — iOS identity

- [x] **Add `ios` block to `apps/mobile/app.config.js`** — Done. `bundleIdentifier: "com.rickysan.tend"`, `supportsTablet: true`. The existing `scheme: "tend"` is used for OAuth deep link.

### 1.2 EAS Build — iOS profiles

- [x] **Extend `apps/mobile/eas.json` for iOS** — Done. `ios: {}` added to development, preview, and production; preview reuses the same env as Android. `eas submit` production has `ios: {}` for TestFlight.

### 1.3 No code changes required for “does it run on iOS?”

- The app is Expo/React Native; **Android/Web are already primary, iOS is secondary** per `ARCHITECTURE.md`.
- Existing `Platform.OS === "ios"` usage (keyboard, date picker, etc.) is already in place.
- Auth uses **browser-based Google OAuth** with `tend://` redirect; the same flow works on iOS as long as redirect URLs are configured (see §2).

---

## 2. Apple and EAS (human-only)

### 2.1 Apple Developer account

- [ ] **Enroll in Apple Developer Program** — [developer.apple.com](https://developer.apple.com/programs/)
  - **Cost:** $99/year.
  - Required for: real-device builds, TestFlight, App Store.
  - Without it you can only run in the iOS Simulator.

### 2.2 EAS credentials (first iOS build)

- [ ] **Run first iOS build:** `eas build --platform ios --profile preview`
  - EAS will prompt for **Apple Team ID** and can **generate and manage** distribution certificates and provisioning profiles (recommended).
  - You’ll need to sign in with your Apple ID when prompted (same account as Developer Program).
  - After the first successful build, EAS stores credentials for future builds.

### 2.3 Google OAuth (for Sign-In on iOS)

- [ ] **Supabase Auth redirect URLs**
  - In Supabase: **Authentication → URL Configuration**
  - Add redirect URL: `tend://**` (or the exact path Supabase uses, e.g. `tend://auth/callback` if you use a path).
  - This allows the browser OAuth flow to return to the app on iOS (and Android) via the `tend://` scheme.

- [ ] **Google Cloud Console (optional but recommended for iOS)**
  - You already have a **Web application** OAuth client for Supabase Google Sign-In.
  - For **browser-based** flow, the redirect goes to Supabase first, then Supabase redirects to `tend://...`. So the **authorized redirect URIs** in Google must include Supabase’s URL (already set). No extra Google client is strictly required for the current flow.
  - If you later add **native** Google Sign-In on iOS, you’d create an **iOS** OAuth client and add the iOS URL scheme there; not needed for current implementation.

---

## 3. Verification

- [ ] **Simulator (no Apple account required)**  
  `pnpm --filter @tldr/mobile dev:ios` (or `npx expo run:ios`) and confirm app runs.

- [ ] **Device build**  
  `eas build --platform ios --profile preview` → install the built `.ipa` on a device (via EAS link or internal distribution).

- [ ] **Sign-in on iOS**  
  On a real device, open the app → Sign in with Google → complete flow and confirm you see the main app with your data.

---

## 4. Summary table

| Item | Owner | Blocking for… |
|------|--------|----------------|
| `ios.bundleIdentifier` in app.config.js | Agent / you | Any iOS build |
| iOS in eas.json (preview + production) | Agent / you | EAS iOS build |
| Apple Developer Program ($99/yr) | You | Device build, TestFlight, App Store |
| EAS Apple credentials (first build) | You | EAS iOS build on device |
| Supabase redirect URL `tend://**` | You | Google Sign-In on iOS |
| Google iOS OAuth client | Optional | Only if you switch to native Google Sign-In |

Once §1 and §2 are done, you can build with:

```bash
cd apps/mobile
eas build --platform ios --profile preview
```

For **beta distribution** (TestFlight or internal), see **`docs/ios-beta-distribution.md`**.
