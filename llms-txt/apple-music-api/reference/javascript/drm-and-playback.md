# DRM and Playback Behavior

DRM probing, playback flow, and browser compatibility for MusicKit JS v3.

## DRM System Probing

On `MusicKit.configure()`, the following DRM systems are probed via `navigator.requestMediaKeySystemAccess()`:

1. `com.microsoft.playready`
2. `com.youtube.playready`
3. `com.widevine.alpha`
4. `org.w3.clearkey`
5. `com.apple.fps` (FairPlay)
6. `com.apple.fairplay`

On `changeToMediaAtIndex()`, a second round of DRM probing occurs with audio-specific configurations (audio/mp4 only, no video capabilities).

## Browser DRM Support

| Browser | Widevine | FairPlay | Full Playback |
|---------|----------|----------|---------------|
| Chrome | Yes | No | Yes (via Widevine) |
| Chromium / Chrome for Testing | No | No | Preview only (30 seconds) |
| Safari | No | Yes | Yes (via FairPlay) |

Chrome launched via automation tools (Playwright, Chrome for Testing, or a fresh `--user-data-dir` without component updates) does not have the Widevine CDM component installed. In that state MusicKit emits `drmUnsupported` and falls back to 30-second preview playback.

## Preview Fallback

When no supported DRM system is available:

1. `drmUnsupported` event fires with the affected MediaItem
2. `MediaItem.canPlay` is `false`
3. `currentPlaybackDuration` is **30 seconds** (preview length)
4. Playback uses the preview URL (`MediaItem.previewURL`) instead of the full HLS stream
5. `play()`, `pause()`, `seekToTime()`, `stop()` all work normally on the preview

When a supported DRM system is available:

1. No `drmUnsupported` event
2. `MediaItem.canPlay` is `true`
3. `currentPlaybackDuration` matches the full song length
4. Playback uses HLS streams via `webPlayback` endpoint

## Network Requests by Operation

### configure()

No network requests.

### authorize()

- Opens `https://authorize.music.apple.com/woa?...` via `window.open()`
- **Requires a user gesture** — the OAuth popup is blocked by browsers if `authorize()` is called outside of a user-initiated handler (click, key press, etc.)
- On completion: `GET /v1/me/storefront` (automatic)
- Does **not** fire `authorizationStatusDidChange` / `authorizationStatusWillChange` when transitioning `notDetermined (0) → authorized (3)` — the authorize path bypasses the setter's change guard. Use the returned Promise or observe subsequent API behavior instead.

### unauthorize()

- `POST play.itunes.apple.com/.../webPlayerLogout`

### setQueue({ songs: [...] })

- `GET /v1/catalog/{storefront}/songs?ids=...`

### changeToMediaAtIndex(n)

- `GET /v1/me/account?meta=subscription`
- (With DRM) `POST play.itunes.apple.com/.../webPlayback` — returns HLS stream URLs
- (With DRM) `GET play.itunes.apple.com/.../widevineCert?t={timestamp}` — Widevine DRM certificate
- (With DRM) `POST play.itunes.apple.com/.../acquireWebPlaybackLicense` — DRM license acquisition
- (With DRM) `GET aod-ssl.itunes.apple.com/.../*.m3u8` — HLS manifest
- (With DRM) `GET aod-ssl.itunes.apple.com/.../*.mp4` (206) — audio segments via Range requests

### During playback

- `POST universal-activity-service.itunes.apple.com/play` — play activity tracking (~30s intervals)

### api.music() catalog endpoints (no auth required)

- `GET /v1/catalog/{storefront}/search?term=...&types=...`
- `GET /v1/catalog/{storefront}/songs?ids=...`
- `GET /v1/catalog/{storefront}/playlists/{id}/tracks`
- `GET /v1/storefronts`

### api.music() personalized endpoints (auth required, 403 without)

- `GET /v1/me/storefront`
- `GET /v1/me/account?meta=subscription`
- `GET /v1/me/library/playlists`

## Unauthorized State Behavior

| Feature | Behavior |
|---------|----------|
| `configure()` | Works |
| `setQueue()` | Works |
| `play()` | Works, but 30-second preview only |
| Catalog API (`/v1/catalog/...`) | Works |
| Personalized API (`/v1/me/...`) | 403 Forbidden |
| `authorize()` | Opens OAuth popup |

## Playback Endpoint Schemas

Request and response shapes for the playback-related endpoints (used by `changeToMediaAtIndex`, `play`, and during playback).

### webPlayback

Endpoint: `POST play.itunes.apple.com/WebObjects/MZPlay.woa/wa/webPlayback`

**Request body:**

```json
{"salableAdamId":"1441164805"}
```

**Response:**

```json
{
  "songList": [
    {
      "hls-key-cert-url": "https://s.mzstatic.com/skdtool_2021_certbundle.bin",
      "artwork-urls": {
        "default": { "url": "https://...55x55bb.jpg" },
        "default@2x": { "url": "https://...110x110bb.jpg" },
        "image-type": "download-queue-item"
      },
      "assets": [
        {
          "flavor": "30:cbcp256",
          "URL": "https://aod-ssl.itunes.apple.com/.../.rphq.aac.wa.m3u8",
          "artworkURL": "https://...600x600bb.jpg",
          "file-size": 1476,
          "md5": "...",
          "metadata": {
            "itemId": "1441164805",
            "itemName": "イエスタデイ (2009 - Remaster)",
            "artistName": "ビートルズ",
            "duration": 125667,
            "bitRate": 256,
            "sampleRate": 44100,
            "kind": "song",
            "fileExtension": "m4p",
            "trackNumber": 13,
            "discNumber": 1,
            "playlistName": "Help!",
            "playlistId": "1441164524"
          }
        },
        {
          "flavor": "34:cbcp64",
          "URL": "https://aod-ssl.itunes.apple.com/.../.cpsl.aac.wa.m3u8",
          "metadata": { "...": "same structure, bitRate: 64" }
        }
      ]
    }
  ]
}
```

Key fields:
- `assets[].URL` — HLS manifest URL MusicKit fetches to begin playback
- `assets[].flavor` — quality/DRM tier (e.g., `30:cbcp256` high quality, `34:cbcp64` standard)
- `assets[].metadata.duration` — song duration in milliseconds
- `hls-key-cert-url` — certificate URL used during DRM license acquisition

### HLS Manifest

A VOD playlist with CBCS encryption, using byte-range references into a single fragmented MP4:

```
#EXTM3U
#EXT-X-TARGETDURATION:10
#EXT-X-VERSION:7
#EXT-X-MEDIA-SEQUENCE:0
#EXT-X-PLAYLIST-TYPE:VOD
#EXT-X-INDEPENDENT-SEGMENTS
#EXT-X-KEY:METHOD=ISO-23001-7,URI="data:;base64,AAAAAFXmbgUAHcJk1YsIgQ=="
#EXT-X-MAP:URI="mzaf_A1441164805.rmhq.aac.wa.mp4",BYTERANGE="1006@0"
#EXTINF:9.98458,
#EXT-X-BYTERANGE:351573@1006
mzaf_A1441164805.rmhq.aac.wa.mp4
#EXTINF:9.98458,
#EXT-X-BYTERANGE:322021@352579
mzaf_A1441164805.rmhq.aac.wa.mp4
...
#EXT-X-ENDLIST
```

Format:
- Single MP4 file served via byte-range requests (not segmented)
- CBCS encryption (`ISO-23001-7`) with inline key URI
- ~10 second chunks, VOD type

### HLS Audio Segments

Endpoint: `GET aod-ssl.itunes.apple.com/.../*.mp4`

- Served as HTTP 206 (Partial Content) via Range requests
- Single MP4 file; each segment is a different byte range of it
- CBCS-encrypted AAC audio

### webPlayerLogout

Endpoint: `POST play.itunes.apple.com/WebObjects/MZPlay.woa/wa/webPlayerLogout`

**Request body:** Empty.

**Response:** HTTP 200, empty body.

**Note:** A CORS preflight `OPTIONS` request is also sent to the same URL.

### widevineCert

Endpoint: `GET play.itunes.apple.com/WebObjects/MZPlay.woa/wa/widevineCert?t={timestamp}`

Fetched once per `changeToMediaAtIndex()` to obtain the Widevine DRM certificate.

**Response:** HTTP 200, `Content-Type: application/octet-stream`, ~705 bytes binary (Widevine certificate).

### acquireWebPlaybackLicense

Endpoint: `POST play.itunes.apple.com/WebObjects/MZPlay.woa/wa/acquireWebPlaybackLicense`

**Request body:**
```json
{"challenge": "CAES...<base64-encoded DRM challenge>..."}
```

**Response:**
```json
{
  "license": "CAIS...<base64-encoded DRM license>...",
  "errorCode": 0,
  "renew-after": 780,
  "status": 0
}
```

`renew-after` is in seconds (~13 minutes); MusicKit may re-acquire the license after this duration.

### universal-activity-service (Play Activity)

Endpoint: `POST universal-activity-service.itunes.apple.com/play`

Sends play activity reports during and after playback:
- First report fires ~1s after playback starts
- Subsequent reports fire at ~30-second intervals during playback
- Additional reports fire after a song completes

**Request body:**
```json
{
  "client_id": "JSCLIENT",
  "event_type": "JSPLAY",
  "data": [{
    "build-version": "AppName/1.0 macOS/10.15.7 model/MacIntel build/0.1.0",
    "container-type": 0,
    "developer-token": "<JWT>",
    "event-reason-hint-type": 1,
    "event-type": 1,
    "feature-name": "song",
    "ids": { "subscription-adam-id": "1441145957" },
    "internal-build": false,
    "media-duration-in-milliseconds": 154040,
    "media-type": 0,
    "offline": false,
    "persistent-id": "9749e1646d61b1e9",
    "private-enabled": false,
    "sb-enabled": true,
    "siri-initiated": false,
    "source-type": 10,
    "start-position-in-milliseconds": 0,
    "store-front": "us",
    "type": 1,
    "user-agent": "...",
    "user-token": "<music user token>",
    "utc-offset-in-seconds": 32400,
    "milliseconds-since-play": 1
  }]
}
```

**Response:** HTTP 200, `Content-Type: application/json`, body: `{}`

### Long-Session Endpoints

The following endpoints are defined in the MusicKit JS source but fire only under long-session conditions (music user token expiration). Developer token expiration does **not** trigger automatic renewal — API calls return HTTP 403 and the application must call `configure()` again with a fresh developer token.

| Pattern | Method | Trigger |
|---|---|---|
| `play.music.apple.com/**/renewMusicToken` | POST | Music user token expiration |
| `**/account/web/infoRefresh` | GET | Account CID refresh |

---

## RepeatMode Queue Behavior

| repeatMode | skipToNextItem at last item | Behavior |
|---|---|---|
| `none` (0) | `playbackState` → `completed` (10), stays on last item | Queue does not wrap |
| `one` (1) | Moves to next item (same as `none` for skip) | Only `play()` repeats current item |
| `all` (2) | Wraps to index 0 | Queue loops |

## Mock Playback Pipeline for Testing

Chrome does not natively support HLS playback via `HTMLAudioElement` (a plain `new Audio('file.m3u8')` fails with `NotSupportedError`). MusicKit uses an internal HLS parser to handle `.m3u8` manifests and `.mp4` segments. Therefore a test mock must route audio through MusicKit's pipeline rather than feed the `<audio>` element directly.

The mock intercepts `webPlayback`, `acquireWebPlaybackLicense`, and `widevineCert` at the browser level — MusicKit captures `window.fetch` at load time, so post-load JS overrides of `window.fetch` are bypassed. The HLS manifest and MP4 segments are served from a local HTTP server that MusicKit fetches directly.

Requirements:

1. **Flavor** (`assets[].flavor`) must match the browser's DRM path, selected at runtime via `window.WebKitMediaKeys?.isTypeSupported(...AVC1)`:
   - Chrome and other non-Safari browsers: flavor must match `\d{1,2}:ctrp\d{2,3}` (e.g., `30:ctrp256`) — CTR encryption
   - Safari (with WebKitMediaKeys AVC1 support): flavor must match `\d{1,2}:cbcp\d{2,3}` (e.g., `30:cbcp256`) — CBC encryption
   - The bitrate suffix must be ≤ `mk.bitrate` setting

2. **`webPlayback` response shape:**
   ```json
   {
     "songList": [{
       "hls-key-cert-url": "http://localhost:PORT/widevineCert.bin",
       "assets": [{
         "flavor": "30:ctrp256",
         "URL": "http://localhost:PORT/silence-br.m3u8",
         "metadata": {"itemId": "<SONG_ID>", "duration": 2000, "bitRate": 256, "kind": "song"}
       }]
     }]
   }
   ```

3. **HLS manifest** must use byte-range format (`#EXT-X-MAP` + `#EXT-X-BYTERANGE` entries referencing a single fragmented MP4). Generate with ffmpeg:
   ```bash
   ffmpeg -f lavfi -i "anullsrc=r=44100:cl=mono" -t 2 -c:a aac -b:a 64k \
     -f hls -hls_segment_type fmp4 -hls_flags single_file -hls_list_size 0 -hls_time 1 \
     silence-br.m3u8 -y
   ```

4. **CORS headers** must be attached to every fulfilled response (the mocked endpoints are cross-origin from `play.itunes.apple.com`):
   - `Access-Control-Allow-Origin: http://localhost:PORT`
   - `Access-Control-Allow-Methods: GET, POST, OPTIONS`
   - `Access-Control-Allow-Headers: *`
   - Respond to `OPTIONS` preflight with status 204

5. **License and certificate responses** can be empty. MusicKit does not reject empty license data or an empty certificate for unencrypted mock segments.

6. **`HTMLMediaElement.prototype.setMediaKeys` constraint.** Chrome (including Chrome for Testing) rejects non-native `MediaKeys` instances with TypeError. The EME stub's `createMediaKeys()` returns a plain JS object, which is not a native `MediaKeys`.

7. **`shouldPlayPreview()` decision.** The function reads `hasAuthorization()` and `hasMusicSubscription()` from the StoreKit closure variable (`Fn.storekit`). If either returns false (or if DRM is unsupported, or the item is not playable), `changeToMediaAtIndex` routes to the 30-second preview URL instead of the DRM/HLS path. StoreKit fields observed: `_authorizationStatus` (numeric, 3 = AUTHORIZED), `userToken` (string, `userTokenIsValid` requires non-empty string), `hasMusicSubscription()` (async).

8. **HLS segment extension.** ffmpeg (`-hls_segment_type fmp4 -hls_flags single_file`) produces `.m4s` files, not `.mp4`. Real Apple Music streams use `.mp4`.

Playback behavior with this mock:
- State transitions: `loading(1) → playing(2) → paused(3) → ended(5) → stopped(4) → completed(10)`
- `currentPlaybackDuration` matches the mock audio length
- `currentPlaybackTime` advances through the track

## Developer Token

- MusicKit validates JWT structure and expiration locally during `configure()`
- Signature verification is **not** performed client-side — a JWT signed with Web Crypto API (browser-side ES256) is accepted
- API calls are validated server-side by Apple's servers
- An expired developer token causes `configure()` to throw `"Initialized with an expired token."`
- If the developer token expires during the session, subsequent API calls return **HTTP 403** (e.g., `GET /v1/me/account?meta=subscription` fails)
- MusicKit does **not** automatically renew the developer token — the application must call `configure()` again with a fresh token. After expiry, `GET /v1/me/account` returns 403 and `changeToMediaAtIndex` fails to complete DRM setup.
