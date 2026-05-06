# Mocking MusicKit JS

Complete list of external interfaces that MusicKit JS v3 touches. Intercepting / overriding every entry on this page lets the real MusicKit code run unmodified while the app observes a fully controlled environment (deterministic playback, offline CI, hermetic tests).

Schemas and request/response shapes are documented in the linked reference files — this page only lists the interception surface and the strategy per entry.

## Interception Strategies — choosing the right layer

| Layer | When to use | Caveats |
|---|---|---|
| **CDP `Fetch.enable` / `Network.requestIntercepted`** | All HTTP traffic, most hermetic approach | Required for anything that goes through `window.fetch`. MusicKit captures `window.fetch` at module load, so in-page `window.fetch` overrides applied **after** `musickit.js` evaluation are bypassed. |
| **In-page override before `musickit.js` load** | DOM-level globals (`navigator.requestMediaKeySystemAccess`, `window.open`, `window.fetch`, `window.WebKit*`) | Must run before `<script src=".../musickit.js">` is evaluated — otherwise the captured reference holds. |
| **Service Worker** | Cross-origin HTTP requests in a same-origin page context | Respects CORS. HLS segment range requests go through SW fine. |
| **Local HTTP server** | Replacing entire hosts (DNS / proxy override) | Requires cert trust for HTTPS and CORS headers on every response. |

CORS headers are mandatory on every mocked response — the real endpoints are cross-origin from the hosting page:
- `Access-Control-Allow-Origin: <page origin>`
- `Access-Control-Allow-Methods: GET, POST, OPTIONS`
- `Access-Control-Allow-Headers: *`
- `OPTIONS` preflight → 204

---

## Network Interfaces

All hosts MusicKit contacts. Group by host for proxy setup; group by method for router-style mocks.

### Authentication / storefront

| Method | URL pattern | Purpose | Mock strategy | Details |
|---|---|---|---|---|
| (popup) | `https://authorize.music.apple.com/woa?...` | OAuth popup opened by `authorize()` | Override `window.open` **before** `musickit.js` loads; return a stub window object, then dispatch the auth completion callback. Must be installed inside a user gesture handler (browser popup blocker). | [drm-and-playback.md › authorize()](drm-and-playback.md#authorize) |
| POST | `https://play.itunes.apple.com/WebObjects/MZPlay.woa/wa/webPlayerLogout` | Invalidates user token; fired by `unauthorize()`. `OPTIONS` preflight + empty body response (HTTP 200) | Stub → 200 empty body | [drm-and-playback.md › webPlayerLogout](drm-and-playback.md#webplayerlogout) |
| GET | `https://api.music.apple.com/v1/me/storefront` | Fetched automatically after authorize completes | Stub → `{ data: [{ id: "<storefrontId>", attributes: {...} }] }` | [drm-and-playback.md › authorize()](drm-and-playback.md#authorize) |
| GET | `https://api.music.apple.com/v1/me/account?meta=subscription` | Called on `changeToMediaAtIndex()` to read subscription status | Stub → account object with desired subscription flags | [drm-and-playback.md › changeToMediaAtIndex](drm-and-playback.md#changetomediaatindexn) |
| POST | `https://play.music.apple.com/**/renewMusicToken` | Fires only when the music user token expires in a long session | Stub → new token response, or let it fail to simulate session expiry | [drm-and-playback.md › Long-Session Endpoints](drm-and-playback.md#long-session-endpoints) |
| GET | `**/account/web/infoRefresh` | Account CID refresh on long session | Stub → 200 | [drm-and-playback.md › Long-Session Endpoints](drm-and-playback.md#long-session-endpoints) |

### Catalog / Library API (`api.music.apple.com`)

All traverse `window.fetch`. Mocking is at the HTTP layer.

| Method | URL pattern | Purpose | Details |
|---|---|---|---|
| GET | `/v1/catalog/{storefront}/songs?ids=...` | `setQueue({ songs: [...] })` resolution | [api.md](api.md) |
| GET | `/v1/catalog/{storefront}/search?term=&types=` | `api.music('search')` | [api.md](api.md) |
| GET | `/v1/catalog/{storefront}/playlists/{id}/tracks` | Playlist expansion | [api.md](api.md) |
| GET | `/v1/storefronts` | Storefront listing | [api.md](api.md) |
| GET | `/v1/me/library/playlists` | Personalized; 403 without auth | [api.md](api.md) |

Mock strategy for all of the above: catch by path regex and return catalog-response-shaped JSON. Personalized endpoints should return 403 when `isAuthorized` state is mocked as false, else 200 with library data.

### DRM and playback (`play.itunes.apple.com` + `aod-ssl.itunes.apple.com`)

These all fire for each `changeToMediaAtIndex()` when DRM is available.

| Method | URL pattern | Purpose | Mock strategy | Details |
|---|---|---|---|---|
| POST | `play.itunes.apple.com/WebObjects/MZPlay.woa/wa/webPlayback` | Returns HLS manifest URL, duration, bitrate, key-cert URL | Stub per schema below; set `assets[].flavor` for the browser's DRM path | [drm-and-playback.md › webPlayback](drm-and-playback.md#webplayback), [Mock pipeline](drm-and-playback.md#mock-playback-pipeline-for-testing) |
| GET | `play.itunes.apple.com/WebObjects/MZPlay.woa/wa/widevineCert?t=<timestamp>` | Widevine certificate (~705 bytes binary) | Stub → arbitrary bytes (accepted for unencrypted mock content) | [drm-and-playback.md › widevineCert](drm-and-playback.md#widevinecert) |
| POST | `play.itunes.apple.com/WebObjects/MZPlay.woa/wa/acquireWebPlaybackLicense` | Widevine / FairPlay license exchange | Stub → `{ license: "", errorCode: 0, "renew-after": 780, status: 0 }` for success; non-zero `errorCode` / `status` triggers `mediaPlaybackError` with reason `MEDIA_LICENSE` | [drm-and-playback.md › acquireWebPlaybackLicense](drm-and-playback.md#acquirewebplaybacklicense) |
| GET | `https://s.mzstatic.com/skdtool_2021_certbundle.bin` | FairPlay SKD certificate bundle (Safari path) referenced by `hls-key-cert-url` | Stub → bytes; or point `hls-key-cert-url` to a local host in the `webPlayback` mock | webPlayback response field |
| GET | `aod-ssl.itunes.apple.com/.../*.m3u8` | HLS VOD manifest | Serve byte-range-format m3u8; see manifest shape in details | [drm-and-playback.md › HLS Manifest](drm-and-playback.md#hls-manifest) |
| GET (206) | `aod-ssl.itunes.apple.com/.../*.mp4` | HLS segments via HTTP Range | Serve a single fragmented MP4 matching `EXT-X-BYTERANGE` offsets | [drm-and-playback.md › HLS Audio Segments](drm-and-playback.md#hls-audio-segments) |

**Flavor selection** (critical for Chrome-vs-Safari): `assets[].flavor` must match the path the browser takes at runtime — see [drm-and-playback.md › Mock Playback Pipeline](drm-and-playback.md#mock-playback-pipeline-for-testing) for the regex rules.

### Play Activity

| Method | URL pattern | Purpose | Mock strategy | Details |
|---|---|---|---|---|
| POST | `universal-activity-service.itunes.apple.com/play` | Usage telemetry (~1s after play start, then every ~30s) | Stub → 200 `{}` (silent acknowledgement). Not required for correct playback; can be ignored as best-effort. | [drm-and-playback.md › universal-activity-service](drm-and-playback.md#universal-activity-service-play-activity) |

### Bootstrap

| Method | URL pattern | Purpose | Mock strategy |
|---|---|---|---|
| GET | `https://js-cdn.music.apple.com/musickit/v3/musickit.js` | MusicKit JS bundle itself | Usually served unmocked. Pin to a specific local copy for deterministic test runs if upstream version drift is a concern. The `<script>` tag **must** carry `data-web-components=""` if `musickitwebcomponentsloaded` needs to fire — see [events.md › Document-Level Events](events.md#document-level-events). |

---

## Browser / DOM APIs

MusicKit also touches browser APIs that are not HTTP-based. Overrides must run **before** `musickit.js` evaluates.

| API | Used for | Mock strategy | Notes |
|---|---|---|---|
| `navigator.requestMediaKeySystemAccess(keySystem, configs)` | DRM probing on `configure()` and again on `changeToMediaAtIndex()` | Replace with a function that resolves for the key systems you want supported (`com.widevine.alpha`, `com.apple.fps`, etc.) or rejects for all. Rejecting fires `drmUnsupported` and downgrades to 30-second preview. | Probed systems: `com.microsoft.playready`, `com.youtube.playready`, `com.widevine.alpha`, `org.w3.clearkey`, `com.apple.fps`, `com.apple.fairplay`. [drm-and-playback.md › DRM Probing](drm-and-playback.md#drm-system-probing). |
| `window.fetch` | All HTTP traffic above | **Captured at module load** — in-page overrides after `musickit.js` runs are bypassed. Either install the override before the script tag, or intercept at CDP / Service Worker level. | See the `?badlicense` pattern in the lab — works because installed pre-load. |
| `window.open` | `authorize()` OAuth popup | Replace to short-circuit the OAuth flow and synthesize a completion message. Must run inside a user gesture. | [drm-and-playback.md › authorize()](drm-and-playback.md#authorize) |
| `window.WebKitMediaKeys` / `window.WebKitMediaKeys.isTypeSupported(...AVC1)` | Branch between Chrome (CTR) and Safari (CBC) flavor matching inside MusicKit | Leave unchanged to match the real browser, or override to force a specific path in cross-browser mocks. | [drm-and-playback.md › Mock Playback Pipeline](drm-and-playback.md#mock-playback-pipeline-for-testing) |
| `window.WebKitPlaybackTargetAvailabilityEvent` | Gates `playbackTargetAvailableDidChange` / `playbackTargetIsWirelessDidChange` | Safari-only. Leave `undefined` on Chrome — those events never fire. To mock them in Safari, dispatch synthetic events on the captured HTMLMediaElement. | [events.md › Safari-only](events.md#safari-only-webkit-gated) |
| `HTMLMediaElement` (internal `<audio>` / `<video>`) | Playback engine | The mock pipeline feeds HLS content through here; do not replace the element. The `<video>` element is injected into `videoContainerElement` as `<video id="apple-music-video-player">`. | [musickit-instance.md › videoContainerElement](musickit-instance.md#videocontainerelement) |
| `MediaSource` / EME (`navigator.requestMediaKeySystemAccess` → `MediaKeys` → `MediaKeySession`) | Backed by HLS.js (bundled inside MusicKit) | Mock at the network layer (license / segments) rather than the EME layer. Non-encrypted test streams pass license/cert=empty bytes. **Note:** `HTMLMediaElement.prototype.setMediaKeys` rejects non-native `MediaKeys` instances with TypeError (observed in Chrome for Testing). | [drm-and-playback.md › Mock Playback Pipeline](drm-and-playback.md#mock-playback-pipeline-for-testing) |

---

## Internal Interfaces (NOT to mock)

These are in-process and require no interception; reaching in here defeats the point of preserving MusicKit's own logic.

- `instance._services.dispatcher` — public event dispatcher. Subscribe via `addEventListener` instead.
- StoreKit → dispatcher bridge — internal routing layer for auth events. **Note:** `storekit.addEventListener(name, cb)` silently no-ops if `name` was not in the event list passed to the internal `Notifications` constructor. Do not attempt to subscribe to arbitrary event names on the StoreKit layer directly.
- HLS.js — bundled, consumes the HLS manifest / segments above. Mock the HTTP layer, not HLS.js.
- The internal `Cn` / `ot` / `Ye` / `st` enums — implementation detail.

**StoreKit internal state (reference):** `shouldPlayPreview()` reads `hasAuthorization()` and `hasMusicSubscription()` from the StoreKit closure variable (`Fn.storekit`). These values cannot be influenced via public instance properties. The StoreKit is reachable via `instance._services.apiManager.store.storekit`, with relevant fields `_authorizationStatus` (numeric, 3 = AUTHORIZED), `userToken` (string), and `hasMusicSubscription()` (async method). `hasAuthorized` getter returns `authorizationStatus > DENIED`. `userTokenIsValid` getter returns `typeof userToken == "string" && userToken.length > 0`.

---

## Minimum Viable Mock

For a deterministic "song plays successfully" scenario, override exactly these:

1. **`navigator.requestMediaKeySystemAccess`** → resolve for Widevine (Chrome) or FairPlay (Safari).
2. **`api.music.apple.com` GET `/v1/me/storefront`** and **`/v1/me/account?meta=subscription`** → authorized subscriber responses.
3. **`api.music.apple.com` GET `/v1/catalog/{storefront}/songs?ids=<id>`** → song catalog entry.
4. **`play.itunes.apple.com` POST `webPlayback`** → HLS URL + flavor matching browser DRM path.
5. **`play.itunes.apple.com` GET `widevineCert`** → any bytes.
6. **`play.itunes.apple.com` POST `acquireWebPlaybackLicense`** → `{ license: "", errorCode: 0, status: 0 }`.
7. **`aod-ssl.itunes.apple.com` GET `*.m3u8`** → byte-range-format manifest.
8. **`aod-ssl.itunes.apple.com` GET `*.mp4`** (Range) → fragmented MP4 segments.
9. **`universal-activity-service.itunes.apple.com` POST `/play`** → 200 `{}` (optional — safe to ignore).

**Note:** `MusicKit.configure({ musicUserToken })` does NOT set `isAuthorized` to true — the `musicUserToken` parameter is accepted but does not trigger the internal authorization flow.
