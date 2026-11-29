# Equity Watchlist on iPhone and Android: plan

**Status:** plan (v5.80.0). Nothing here is built yet except step 0, which already works.
**Owner:** Nishanth

## The short version
Wrap the existing web app in a thin native shell with **Capacitor**, rather than rewriting it in React Native or Flutter. Each phone app opens your own server, the same way the browser does. A rewrite would mean building all 42 screens a second time and keeping two apps in step. The shell reuses every screen as it is and adds the things only a native app can do:
- push notifications that don't need Telegram;
- Face ID or fingerprint to open the app;
- the share sheet for TradingView files and Excel exports;
- tapping an alert opens that stock.

Your data, broker logins and AI keys stay on your server. The app holds only your sign-in.

| Phase | What you get | Effort | Cost |
|---|---|---|---|
| 0. Install the web app (works today) | Home-screen icon, full screen, no browser bar | none | free |
| 1. Web push | Alerts as phone notifications, no Telegram needed | 2–3 days | free |
| 2. Android app (Capacitor) | Real app: notifications, fingerprint lock, share sheet, open-from-alert | ~1 week | free to sideload; $25 once for Play Store |
| 3. iPhone app (same code) | Same on iPhone, installed through TestFlight | 3–4 days after phase 2 | $99 a year (Apple Developer Program); needs a Mac or a cloud Mac build |
| 4. Polish | Offline last-seen holdings, home-screen widget, app badge with alert count | as wanted | free |

## 0. Install the web app (works today)
The app is already an installable web app: `manifest.webmanifest` and `sw.js`, plus **Menu → Install app**.
- **Android (Chrome):** Menu → Install app.
- **iPhone (Safari):** Share → Add to Home Screen.

It must be opened from the **https** address (DEPLOYMENT.md). Phones refuse to install from plain http.

## 1. Web push (before any native app)
Notifications for installed web apps work on Android (Chrome) and on iPhone (iOS 16.4 or later, only when the app was added to the Home Screen). This gives alerts without Telegram, and the same server code serves the native apps later.
- **Server:**
  - Generate VAPID keys once, saved as a secret file.
  - `POST /api/push/subscribe` saves each phone's subscription per login, in `push.json`, which is a secret file.
  - A `webPush()` sender built on `node:crypto` (ECDH + aes128gcm + ES256 JWT, about 150 lines; the app keeps its no-dependency rule).
  - `phonePush()` sends to Telegram **and** to push subscriptions, using the same `wants()` filter. Setup alerts, swing stops, price alerts, digests and the tax reminder all come through for free.
- **Browser:**
  - Alerts → "Notifications on this phone" button. It asks permission and subscribes.
  - `sw.js` gets `push` and `notificationclick` handlers. Tapping opens `/#swing`, `/#screens` or the stock.
- **Tests:** payload encryption against the RFC 8291 test vectors; the subscribe API; `phonePush` fans out to both channels.

## 2. Android app (Capacitor)
**Shape.** A new folder `mobile/` with `capacitor.config.ts`, the `android/` and `ios/` projects, and a tiny `www/` holding only a first-run screen ("Your server address", e.g. `https://watchlist.example.com`). After that, the WebView loads your server directly. App updates then ship with the server, and a store release is needed only when native code changes.

**Native features.**
| Need | Plugin | Notes |
|---|---|---|
| Notifications | `@capacitor/push-notifications` (Firebase Cloud Messaging) | Server: a `fcm` channel next to web push. The phone's token is registered per login; the FCM service-account key is a secret file. |
| Fingerprint / face unlock | a biometric plugin (e.g. `@capgo/capacitor-native-biometric`) | Lock after 5 minutes in the background; the session cookie stays on the device. |
| Downloads (Excel, TradingView .txt, CSV) | `@capacitor/filesystem` + `@capacitor/share` | A WebView ignores `<a download>`. Add `window.saveFile(name, blob)` in `ui.js`: the share sheet in the app, the normal download in a browser. |
| Broker sign-in (Kite OAuth) | `@capacitor/browser` + app link | The login opens in the system browser. `/api/kite/callback` ends with a link back into the app (`https://<server>/app-return`, set up as an Android App Link / iOS Universal Link). |
| Open a stock from an alert | notification `data.url` → `location.hash` | Same URLs as the web. |
| Status bar, safe areas, back button | `@capacitor/status-bar`, `@capacitor/app` | The Android back button closes dialogs, then goes back a view, then leaves the app. |
| Haptics on actions | `@capacitor/haptics` | Optional. |

**Server changes.**
- Recognise the app (User-Agent `EquityWatchlistApp/<ver>`) for app-only bits, such as hiding "Install app".
- `SameSite=Lax` cookies already work in the WebView (same origin).
- Add a `Content-Security-Policy` that allows the `capacitor://` scheme.

**Distribution.** Either a signed APK installed directly (fine for you and your wife; "install unknown apps" once), or the Play Store ($25 once; a privacy policy and the Data safety form are needed). For a private app, start with the APK.

## 3. iPhone app (same project)
- `npx cap add ios`, with the same plugins. Push goes through APNs: an APNs key in Firebase, or direct.
- **Build:**
  - Xcode on a Mac, or
  - a cloud build (GitHub Actions macOS runner, Codemagic, Ionic Appflow), with no Mac needed day to day.
- **Install:** TestFlight with up to 100 internal testers (you and your wife). TestFlight builds expire after 90 days, so re-upload about quarterly; a CI job can do it.
- **App Store (public) listing: not recommended.** Apple can turn down an app that is mainly a website in a wrapper (guideline 4.2), and a self-hosted finance app for one family doesn't need a public listing.
- Capacitor 8.5 (July 2026) requires the iOS UIScene lifecycle for Xcode 27 builds: start on the current Capacitor and run `npx cap migrate` on upgrades.

## 4. Later
- **Offline view:** the service worker keeps the last Home, Holdings and Net worth answers. They are shown with "as of <time>" and greyed out when offline. Private data stays on your device only; it is cleared on sign-out.
- **Home-screen widget:** today's P/L and alerts. This needs native widget code (SwiftUI / Android Glance) reading a small `/api/widget` summary.
- **App icon badge:** the unread alert count.

## Testing
- **Web layer:**
  - `npm run mobile` (Playwright, 13 phone/tablet sizes × 42 screens) stays the main check.
  - Add an "app" device with the app's User-Agent.
- **Native shell:** Appium (UiAutomator2 / XCUITest). Switch into the WebView context and reuse the same selectors. Smoke run:
  1. First-run server screen
  2. Sign-in
  3. Biometric lock
  4. Each bottom tab
  5. Share a TradingView file
  6. Kite login round trip
  7. A push notification that opens a stock
- **Device farm:** BrowserStack or AWS Device Farm for older iPhones (iOS 15/16) and low-end Android. The web app already targets iOS 15+ and Android WebView 90+.

## Decisions for you
1. **Phone access to the server:** is the server reachable over https from your phone (the AWS domain)? Every app option needs that. Phase 0 already works there.
2. **Notifications:** keep Telegram as well, or move to app notifications only?
3. **iPhone:** pay for the Apple Developer Program (TestFlight), or use the installed web app only on iPhone and the native app on Android?
4. **Builds:** your own Mac, or a cloud build?

## Sources
- [Capacitor 8.5 released (Ionic blog, 31 July 2026)](https://ionic.io/blog/capacitor-8-5-released)
- [Announcing Capacitor 8 (Ionic blog)](https://ionic.io/blog/announcing-capacitor-8)
- [Apple Developer Program enrolment](https://developer.apple.com/support/enrollment/)
- [Apple Developer Program cost and TestFlight limits (2026)](https://studio.adalo.com/blog/apple-developer-program-guide)
