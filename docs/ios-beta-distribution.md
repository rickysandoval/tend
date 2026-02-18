# iOS Beta Distribution — What You (the Human) Need to Do

This doc is for **you**, not the agent. It explains how to get a **beta build** of Tend onto **iPhones** so other people can use it.

You have two main options:

1. **Internal distribution (EAS)** — Share a link; testers install directly. No App Store Connect required. Best for a small, trusted group.
2. **TestFlight** — Apple’s official beta channel. Testers use the TestFlight app. Required if you want “up to 100 internal testers” or “up to 10,000 external testers” and a store-like experience.

---

## Prerequisites

Before you can ship any iOS beta:

- [ ] **iOS build works** — You’ve completed **`docs/ios-build-checklist.md`** (app.config `ios.bundleIdentifier`, eas.json iOS profiles, Apple Developer account, EAS credentials, Supabase redirect URL).
- [ ] **One successful iOS build** — e.g. `eas build --platform ios --profile preview` has completed and you have an `.ipa` (or EAS build link).

---

## Option A: Internal distribution (EAS link)

**No TestFlight, no App Store Connect app record.** Good for a handful of testers (e.g. co-founders, friends).

### What you do

1. **Build for internal distribution**
   ```bash
   cd apps/mobile
   eas build --platform ios --profile preview
   ```
   Use the **preview** profile (same as Android). It’s already set to `"distribution": "internal"` in spirit; for iOS it produces an `.ipa` suitable for ad hoc install.

2. **Share the build**
   - When the build finishes, EAS shows a **link** (and QR code) on the build page.
   - Send that link to testers.

3. **What testers need**
   - **iPhone** with enough free space.
   - **Your testers’ device UDIDs must be registered** with your Apple account for ad hoc distribution. EAS can help collect UDIDs (e.g. via a registration link); or you add devices in [Apple Developer → Devices](https://developer.apple.com/account/resources/devices/list).
   - They open the link on the **iPhone**, follow the prompts, and install the app. They may need to **trust the developer** in Settings → General → VPN & Device Management (or “Profiles & Device Management”) the first time.

**Limitation:** Ad hoc builds are tied to a list of device IDs (max 100 per year on a standard account). Adding/removing testers means new builds and updated device list.

---

## Option B: TestFlight (Apple’s beta channel)

**Best for:** “I want testers to get the app from TestFlight and get updates the same way.” Requires an app in App Store Connect.

### Step 1: Create the app in App Store Connect (one-time)

1. Go to [App Store Connect](https://appstoreconnect.apple.com) → **Apps** → **+** → **New App**.
2. Choose **iOS**, name (e.g. **Tend**), primary language, bundle ID (must match `ios.bundleIdentifier` in app.config, e.g. `com.rickysan.tend`), SKU (e.g. `tend-ios`).
3. Create the app. You don’t need to fill in store listing or pricing to use TestFlight.

### Step 2: Build and upload to TestFlight

1. **Build with the production profile** (so the build is suitable for TestFlight):
   ```bash
   cd apps/mobile
   eas build --platform ios --profile production
   ```
   Ensure **production** in `eas.json` has `"ios": {}` and no `simulator: true`. EAS will use the right provisioning for App Store distribution.

2. **Submit the build to App Store Connect**
   ```bash
   eas submit --platform ios --profile production --latest
   ```
   Or submit a specific build:
   ```bash
   eas submit --platform ios --profile production --id <build-id>
   ```
   - First time: EAS may ask for **App Store Connect API key** or **Apple ID + app-specific password** to upload. See [EAS Submit — iOS](https://docs.expo.dev/submit/ios/).
   - The build will appear in App Store Connect under **TestFlight** after processing (often 5–15 minutes).

### Step 3: Add testers

1. In App Store Connect → your app → **TestFlight**.
2. **Internal testers** (up to 100):
   - **Users and Access** → **People** → add people with **App Manager**, **Developer**, or **Marketing** role (or **Admin**). They’ll see the app under TestFlight automatically; no email invite needed.
3. **External testers** (up to 10,000):
   - In TestFlight, create a **group** (e.g. “Beta testers”), add the build to the group, then add **external testers** by email. Apple sends the invite; testers install the **TestFlight** app from the App Store, then open the invite and install your app.

### Step 4: What testers do

1. Install **TestFlight** from the App Store (if they don’t have it).
2. Open the **invite link** (external) or open TestFlight and your app appears (internal).
3. Accept the invite and tap **Install** for Tend.
4. Open Tend and sign in with Google as usual.

---

## Checklist: “I want a beta on iOS”

- [ ] Apple Developer account ($99/yr) and EAS iOS build working (see **ios-build-checklist.md**).
- [ ] Supabase redirect URL includes `tend://**` so Google Sign-In works on iOS.
- [ ] Choose:
  - **Internal only (EAS link):** Build with `preview`, share EAS link, register testers’ device UDIDs.
  - **TestFlight:** Create app in App Store Connect, build with `production`, `eas submit`, add internal/external testers in TestFlight.

---

## Releasing updates (beta)

- **Internal (EAS link):** Run a new `eas build --platform ios --profile preview`, share the new link. Testers install the new build (replace the old one).
- **TestFlight:** Run `eas build --platform ios --profile production`, then `eas submit --platform ios --profile production --latest`. After Apple processes the build, testers get an update in the TestFlight app.

---

## Troubleshooting

| Problem | What to check |
|--------|----------------|
| “Untrusted developer” on device | Settings → General → VPN & Device Management → trust your developer certificate. |
| Sign-in fails on iOS | Supabase Auth redirect URLs include `tend://**`; Google OAuth (if used) is configured for the same redirect. |
| Build fails: “No valid signing identity” | Run `eas credentials` and let EAS regenerate iOS credentials, or link your Apple Team ID. |
| Submit fails: “Bundle ID doesn’t match” | `ios.bundleIdentifier` in app.config.js must match the app in App Store Connect. |

For EAS and Expo details: [EAS Build — iOS](https://docs.expo.dev/build-reference/ios-builds/), [EAS Submit — iOS](https://docs.expo.dev/submit/ios/), [Internal distribution](https://docs.expo.dev/tutorial/eas/internal-distribution-builds/).
