# Events

Events and Event Handling in MusicKit on the Web.

## Loaded Event

The `MusicKit` global is not immediately available when the JS file is evaluated. Listen for the `musickitloaded` event on `document`:

```javascript
document.addEventListener('musickitloaded', async function () {
  // MusicKit global is now defined.
});
```

---

## Events Published on the MusicKit Instance

Listen via `addEventListener` method:

```javascript
const music = MusicKit.getInstance();
music.addEventListener('nowPlayingItemDidChange', ({ item: nowPlayingItem }) => {
  console.log('NOW PLAYING', nowPlayingItem.attributes.name);
});
```

Instance events cannot be subscribed before `configure()` resolves. Re-entry of `MusicKit.configure()` replaces the internal dispatcher and invalidates all prior listeners.

**Two dispatcher routes:** Events arrive via either the instance dispatcher directly, or via the StoreKit service → bridge → instance dispatcher. Authorization/storefront events take the second route. Both deliver to the same public `addEventListener` surface.

---

## Event Reference

### Authorization Events

| Event | Description |
|-------|-------------|
| `authorizationStatusDidChange` | Authorization status has changed |
| `authorizationStatusWillChange` | Authorization status is about to change |
| `userTokenDidChange` | User token changed (`undefined` after unauthorize) |
| `storefrontCountryCodeDidChange` | Storefront country code changed |
| `storefrontIdentifierDidChange` | Storefront identifier changed |
| `apiStorefrontChanged` | Instance-level `storefrontId` setter was invoked |

### Playback State Events

| Event | Description |
|-------|-------------|
| `playbackStateWillChange` | Playback state is about to change |
| `playbackStateDidChange` | Playback state has changed |
| `playbackTimeDidChange` | Current playback time has changed (fires ~5×/sec during playback) |
| `playbackDurationDidChange` | Playback duration has changed |
| `playbackProgressDidChange` | Playback progress has changed (0..1) |
| `bufferedProgressDidChange` | Buffered progress has changed (0..100, **percent**) |
| `playbackBitrateDidChange` | Playback bit rate has changed |
| `playbackRateDidChange` | Playback rate has changed |
| `playbackVolumeDidChange` | Player volume has changed |

### Now Playing Events

| Event | Description |
|-------|-------------|
| `nowPlayingItemWillChange` | Currently playing MediaItem is about to change |
| `nowPlayingItemDidChange` | Currently playing MediaItem has changed |
| `metadataDidChange` | MediaItem's metadata has finished loading |
| `mediaItemStateWillChange` | MediaItem's state is about to change |
| `mediaItemStateDidChange` | MediaItem's state has changed |
| `mediaElementCreated` | Internal `<audio>` or `<video>` element was created (fires once on first playback) |
| `playerTypeDidChange` | Internal player class changed (song / radio / video) |
| `playerActivate` | Internal player was activated during `changeToMedia*` setup |

### Queue Events

| Event | Description |
|-------|-------------|
| `queueIsReady` | Queue data loaded and ready to play |
| `queueItemsDidChange` | Items in queue have changed |
| `queuePositionDidChange` | Current queue position has changed |
| `queueModified` | Items were added to or removed from the queue |
| `queue.created` | Queue object was instantiated (internal event, dotted literal name) |
| `queue.ready` | Queue finished initializing (fires after `queue.created`) |

### Mode / Capability Events

| Event | Description |
|-------|-------------|
| `shuffleModeDidChange` | Shuffle mode has changed |
| `repeatModeDidChange` | Repeat mode has changed |
| `autoplayEnabledDidChange` | Autoplay setting changed |
| `capabilitiesChanged` | Playback control capabilities changed |

### Media / Playback Lifecycle Events

| Event | Description |
|-------|-------------|
| `mediaCanPlay` | Player has enough data to start playback |
| `mediaPlaybackError` | Player threw an MKError during playback |
| `playInitiated` | `play()` was successfully initiated for an item |
| `drmUnsupported` | Required DRM is unavailable; playback falls back to 30-second preview |
| `playbackPlay` | A play action was executed (internal) |
| `playbackPause` | A pause action was executed (internal) |
| `playbackSeek` | A seek action was executed (internal) |
| `playbackSkip` | A skip action was executed (internal) |
| `playbackStop` | A stop / end-of-track / seamless transition occurred (internal) |
| `playerExit` | Page is being unloaded while playback is active (`pagehide`) |
| `seamlessAudioTransition` | Transitioned to the next track without a gap (gapless albums) |
| `userActivityIntent` | A user-initiated action is pending resolution (internal) |
| `applicationActivityIntent` | An application-initiated action is pending (internal) |

### Track Events (audio / subtitle tracks on media video)

| Event | Description |
|-------|-------------|
| `audioTrackAdded` | Audio track list updated |
| `audioTrackChanged` | Playing audio track changed |
| `textTrackAdded` | Text track list updated |
| `textTrackChanged` | Playing text track changed |
| `forcedTextTrackChanged` | Forced text track changed |
| `audioTrackRemoved` | Audio track removed (**Safari native HLS path only**) |
| `textTrackRemoved` | Text track removed (**Safari native HLS path only**) |

### Station / Live Radio Events

| Event | Description |
|-------|-------------|
| `timedMetadata` | Timed metadata observed on the current position |
| `timedMetadataDidChange` | Timed metadata (track info within a station) changed |
| `bufferTimedMetadataDidChange` | Timed metadata for an upcoming buffered segment changed |

### Presentation / Player Multiplexing

| Event | Description |
|-------|-------------|
| `presentationModeDidChange` | Picture-in-picture entered or exited |
| `primaryPlayerDidChange` | Primary player for playback transitioned to a different internal player |

### HLS Content Metadata Events

Triggered by markers in `MediaItem.hlsMetadata` or HLS manifest tags. Apple Music's standard streams usually do not include these markers; they are most visible on branded station / music-video content.

| Event | Description |
|-------|-------------|
| `mediaSkipAvailable` | Skip span (e.g., intro) became available at the current position |
| `mediaRollEntered` | A pre-roll / post-roll marker range was entered |
| `mediaUpNext` | `up-next.start` position was reached |
| `player.hls.daterangeUpdated` | HLS `EXT-X-DATERANGE` tag was updated (music-video only). **Listen on the literal dispatched name, not a `Cn`/enum key.** |

### Subscription / Account Events

| Event | Description |
|-------|-------------|
| `eligibleForSubscribeView` | Playback paused on content that requires subscription (non-subscriber accounts only; does not fire for subscribers) |

---

## Event Callback Payloads

All shapes below are runtime-verified on Chrome 147 with an authorized subscriber account unless marked Safari-only or source-verified.

### Authorization

#### `authorizationStatusDidChange`

```javascript
music.addEventListener('authorizationStatusDidChange', ({ authorizationStatus }) => {
  // authorizationStatus: 0 = not determined, 3 = authorized
});
```

**Important:** Does **not** fire on `authorize()` when the status transitions 0 → 3 (the internal setter bypasses its change guard on that path). It does fire on `unauthorize()` (3 → 0).

#### `authorizationStatusWillChange`

```javascript
music.addEventListener('authorizationStatusWillChange', ({ authorizationStatus, newAuthorizationStatus }) => {});
```

Same firing caveat as `authorizationStatusDidChange`.

#### `userTokenDidChange`

```javascript
music.addEventListener('userTokenDidChange', ({ userToken }) => {
  // userToken: string | undefined (undefined after unauthorize)
});
```

#### `storefrontCountryCodeDidChange`

```javascript
music.addEventListener('storefrontCountryCodeDidChange', ({ storefrontCountryCode }) => {});
```

#### `storefrontIdentifierDidChange`

```javascript
music.addEventListener('storefrontIdentifierDidChange', ({ storefrontIdentifier }) => {});
```

Fires on direct assignment to the internal StoreKit `storefrontIdentifier`. `MusicKit.configure({ storefrontId })` re-entry does not trigger this event.

#### `apiStorefrontChanged`

```javascript
music.addEventListener('apiStorefrontChanged', ({ storefrontId }) => {});
```

Fires when `instance.storefrontId` is reassigned (setter path).

---

### Playback state / time

#### `playbackStateDidChange` / `playbackStateWillChange`

```javascript
music.addEventListener('playbackStateDidChange', ({ oldState, state, nowPlayingItem }) => {
  // nowPlayingItem may be undefined (e.g., after stop or when logged out)
});
```

Observed transitions: `0 → 2 → 8 → 1 → 2` (initial play), `2 → 3` (pause), `3 → 6 → 3` (seek while paused), `3 → 2` (resume), `2 → 3 → 6 → 4` (stop), `8 → 4` (unauthorize while playing).

#### `playbackTimeDidChange`

```javascript
music.addEventListener('playbackTimeDidChange', ({ currentPlaybackDuration, currentPlaybackTime, currentPlaybackTimeRemaining }) => {});
```

Fires ~5 times per second during playback.

#### `playbackDurationDidChange`

Two shapes depending on firing path:

```javascript
// Initial firing (includes duration directly)
music.addEventListener('playbackDurationDidChange', ({ duration, type, target, currentTarget }) => {
  // type === 'durationchange'
});

// Subsequent firings pass the raw HTMLMediaElement durationchange Event
```

#### `playbackProgressDidChange`

```javascript
music.addEventListener('playbackProgressDidChange', ({ progress }) => {
  // progress: 0..1
});
```

#### `bufferedProgressDidChange`

```javascript
music.addEventListener('bufferedProgressDidChange', ({ progress }) => {
  // progress: 0..100 (percent)
});
```

#### `playbackBitrateDidChange`

```javascript
music.addEventListener('playbackBitrateDidChange', ({ bitrate }) => {
  // bitrate: 64 (STANDARD) or 256 (HIGH)
});
```

#### `playbackRateDidChange` / `playbackVolumeDidChange` / `metadataDidChange` / `mediaCanPlay`

These wrap the raw HTMLMediaElement DOM event:

```javascript
music.addEventListener('playbackRateDidChange', (event) => {
  // event: DOM Event, event.type === 'ratechange'
});
music.addEventListener('playbackVolumeDidChange', (event) => {
  // event.type === 'volumechange'
});
music.addEventListener('metadataDidChange', (event) => {
  // event.type === 'loadedmetadata'
});
music.addEventListener('mediaCanPlay', (event) => {
  // event.type === 'canplay'
});
```

---

### Now playing / media item

#### `nowPlayingItemDidChange` / `nowPlayingItemWillChange`

```javascript
music.addEventListener('nowPlayingItemDidChange', ({ item }) => {
  // item: MediaItem | undefined (undefined when playback ends or logs out)
});
```

Both variants carry `{ item }`. `nowPlayingItemWillChange` fires with the current `item` before it changes (it is **not** an empty object).

#### `mediaItemStateDidChange` / `mediaItemStateWillChange`

```javascript
music.addEventListener('mediaItemStateDidChange', (item) => {
  // item: MediaItem instance (payload is the MediaItem itself, not wrapped)
});
```

#### `mediaElementCreated`

Fires once when the internal media element is created (first playback attempt).

```javascript
music.addEventListener('mediaElementCreated', (element) => {
  // element: HTMLAudioElement (songs/radio) or HTMLVideoElement (music videos)
});
```

#### `playerTypeDidChange`

```javascript
music.addEventListener('playerTypeDidChange', ({ player }) => {
  // player: AudioPlayer | HlsJsAudioPlayer | HlsJsVideoPlayer
  // AudioPlayer → song, HlsJsAudioPlayer → radio station, HlsJsVideoPlayer → music video
});
```

#### `playerActivate`

```javascript
music.addEventListener('playerActivate', () => {
  // no payload (undefined)
});
```

Fires during `changeToMedia*` setup when the internal player is activated.

---

### Queue

#### `queueIsReady`

Fired after `setQueue` resolves, once queue data has loaded.

```javascript
music.addEventListener('queueIsReady', (items) => {
  // items: Array<MediaItem> — the queue contents (array directly, not wrapped)
});
```

#### `queueItemsDidChange`

```javascript
music.addEventListener('queueItemsDidChange', (items) => {
  // items: Array<MediaItem>
});
```

#### `queuePositionDidChange`

```javascript
music.addEventListener('queuePositionDidChange', ({ oldPosition, position }) => {
  // Initial position is -1 before changeToMediaAtIndex() completes.
});
```

#### `queueModified`

```javascript
music.addEventListener('queueModified', ({ start, added, removed }) => {
  // start: number - insertion/removal index
  // added: Array<MediaItem>
  // removed: Array<MediaItem>
});
```

Fires on `playLater` (add-only), `clearQueue` (remove-only), and related mutations.

#### `queue.created` / `queue.ready`

The event names are the dotted literal strings `"queue.created"` and `"queue.ready"`.

```javascript
music.addEventListener('queue.created', (queue) => {
  // queue: Queue instance (the payload IS the Queue itself)
});
music.addEventListener('queue.ready', (queue) => {
  // queue: Queue instance; fires after queue.created once initialization finishes
});
```

---

### Modes / capabilities

#### `shuffleModeDidChange` / `repeatModeDidChange`

```javascript
music.addEventListener('shuffleModeDidChange', (mode) => {
  // mode: number, passed directly (not wrapped in an object)
});
music.addEventListener('repeatModeDidChange', (mode) => {
  // mode: number, passed directly
});
```

#### `autoplayEnabledDidChange`

```javascript
music.addEventListener('autoplayEnabledDidChange', (enabled) => {
  // enabled: boolean, passed directly
});
```

#### `capabilitiesChanged`

Fires with no payload (`undefined`). Use `instance` reads (e.g., queue / player state) inside the listener.

```javascript
music.addEventListener('capabilitiesChanged', () => {
  // Triggered after setQueue, on queue/player changes, and on live/isTracksStation transitions.
});
```

---

### Playback lifecycle (user / application intents)

#### `playInitiated`

```javascript
music.addEventListener('playInitiated', ({ item, timestamp }) => {
  // item: MediaItem, timestamp: number (ms)
});
```

#### `drmUnsupported`

```javascript
music.addEventListener('drmUnsupported', ({ item, isPlaying }) => {
  // item: MediaItem that could not be played via DRM
  // isPlaying: boolean at the moment DRM unsupported was detected
  // Playback falls back to the 30-second preview for this item.
});
```

#### `mediaPlaybackError`

```javascript
music.addEventListener('mediaPlaybackError', (error) => {
  // error: MKError {
  //   isMKError: true,
  //   reason: string,           // e.g., "MEDIA_LICENSE", "MEDIA_PLAYBACK"
  //   description: string,      // dynamic — mirrors `reason`
  //   dialog: undefined,
  //   data: Object,             // underlying error payload
  //   name: string,
  //   message: string,
  // }
});
```

The `reason` / `description` are dynamic. Internal HLS.js subsystem errors (`playbackLicenseError`, `playbackSessionError`, `loadSegmentError`) all re-publish as `mediaPlaybackError` with their respective reason strings. See [MKError](mkerror.md) for all possible `reason` values.

#### `playbackPlay`

```javascript
music.addEventListener('playbackPlay', ({ item, position, playingDate, userInitiated, isPlaying }) => {
  // playingDate: Date for station playback, undefined for songs
  // isPlaying: present in some firing paths
});
```

#### `playbackPause`

```javascript
music.addEventListener('playbackPause', ({ item, position, playingDate, isPlaying }) => {});
```

#### `playbackSeek`

```javascript
music.addEventListener('playbackSeek', ({ item, startPosition, position, playingDate, startPlayingDate, seekReasonType }) => {});
```

#### `playbackSkip`

```javascript
music.addEventListener('playbackSkip', ({ item, userInitiated, direction, position }) => {
  // direction: 2 = next
});
```

#### `playbackStop`

Three distinct shapes depending on stop cause:

```javascript
// Manual stop via stop()
{ item, position, startPosition, playingDate, startPlayingDate, isPlaying }

// Auto-stop at end of track
{ item, position, playingDate, endReasonType, isPlaying }

// Seamless transition (immediately precedes seamlessAudioTransition)
{ userInitiated, endReasonType, seamlessAudioTransition: true, position, isPlaying }
//   — note: no `item`, no `startPosition` in this variant
```

#### `userActivityIntent` / `applicationActivityIntent`

```javascript
music.addEventListener('userActivityIntent', ({ userInitiated, endReasonType, direction }) => {
  // direction is present on skip (e.g., value 2 = next)
});
music.addEventListener('applicationActivityIntent', ({ endReasonType, userInitiated }) => {
  // Fires before stop on re-configure and similar application-initiated actions.
});
```

#### `playerExit`

```javascript
music.addEventListener('playerExit', ({ item, position, isPlaying }) => {
  // Triggered by the page's `pagehide` while `isPlaying` is true.
});
```

#### `seamlessAudioTransition`

```javascript
music.addEventListener('seamlessAudioTransition', ({ previous, current }) => {
  // previous: MediaItem | undefined, current: MediaItem
});
```

Fires on gapless track transitions (consecutive tracks of gapless albums). Non-gapless pairs take the normal `playbackStop` → next-item path.

---

### Tracks (music video)

#### `audioTrackAdded`

```javascript
music.addEventListener('audioTrackAdded', (tracks) => {
  // tracks: Array<{
  //   id: number, label: string, language: string,
  //   enabled: boolean, kind: string, characteristics: string[]
  // }>
});
```

#### `audioTrackChanged`

```javascript
music.addEventListener('audioTrackChanged', ({ selectedId }) => {});
```

#### `textTrackAdded`

```javascript
music.addEventListener('textTrackAdded', (tracks) => {
  // tracks: Array<{ id, label, language, mode, kind }> (empty array when no subtitle tracks)
});
```

#### `textTrackChanged`

```javascript
music.addEventListener('textTrackChanged', ({ track, hidden, interstitialId, interstitialAssetId, appItemId }) => {
  // track: undefined (default / Off) OR a full track descriptor:
  // {
  //   itemId: string, mediaOptionType: number, mediaType: string,
  //   relativeUrl: string | undefined, groupId: string,
  //   channels: number | undefined, groupCodecList: string[],
  //   name: string, type: string, default: boolean, autoselect: boolean,
  //   forced: boolean, characteristics: string[], persistentID: number,
  //   id: number, mediaOptionId: string, lang: string, inStreamID: string
  // }
});
```

#### `forcedTextTrackChanged`

```javascript
music.addEventListener('forcedTextTrackChanged', (payload) => {
  // payload: undefined (no payload; fires immediately before the first textTrackChanged
  // when switching to a real subtitle track).
});
```

#### `audioTrackRemoved` / `textTrackRemoved`

**Not fired in Chrome** (HLS.js extension path has no removetrack dispatch). Safari's native HLS path dispatches a DOM `TrackEvent`. See [Events Not Fired in Chrome](#events-not-fired-in-chrome) below.

---

### Station / live radio

#### `timedMetadataDidChange`

```javascript
music.addEventListener('timedMetadataDidChange', (metadata) => {
  // metadata: TimedMetadata { performer, title, album, links: Array,
  //                           storefrontAdamIds: Object, ... }
});
```

#### `timedMetadata`

```javascript
music.addEventListener('timedMetadata', ({ item, position, playingDate, storefrontId, metadata }) => {});
```

#### `bufferTimedMetadataDidChange`

```javascript
music.addEventListener('bufferTimedMetadataDidChange', ({ item, metadata, position, playingDate }) => {});
```

---

### Presentation / player multiplexing

#### `presentationModeDidChange`

```javascript
music.addEventListener('presentationModeDidChange', ({ mode }) => {
  // mode: 0 = pictureinpicture, 1 = inline
});
```

Triggered via `<video>.requestPictureInPicture()` / `exitPictureInPicture()` on the injected `<video id="apple-music-video-player">` inside `videoContainerElement`. Fullscreen transitions do **not** trigger this event.

#### `primaryPlayerDidChange`

```javascript
music.addEventListener('primaryPlayerDidChange', ({ target }) => {
  // target: AudioPlayer | HlsJsAudioPlayer | HlsJsVideoPlayer
});
```

Fires only when the player's `_isPrimaryPlayer` flag transitions **true → false** (not false → true).

---

### HLS content metadata

Dispatched based on `MediaItem.hlsMetadata` markers and HLS manifest tags.

#### `mediaSkipAvailable`

```javascript
music.addEventListener('mediaSkipAvailable', ({ start, duration, target, label, promo }) => {
  // promo (optional): {
  //   enabled, image, "image-height", "image-width",
  //   genre, "release-year", "rating-display-name", "rating-system",
  //   "canonical-id", title, "rating-tag", "rating-rank",
  //   "up-next": { "is-added", "add-label", "added-label" },
  //   runtime
  // }
});
```

Trigger keys in `hlsMetadata`: `skip.count` > 0, plus `skip.{i}.{start,duration,target,label}` per skip. Publishes when playback position enters the `[start, start+duration]` window.

#### `mediaRollEntered`

```javascript
music.addEventListener('mediaRollEntered', ({ index, type, skippable, "adam-id": adamId, start, duration, "dynamic-id": dynamicId }) => {
  // type: "pre-roll" | "post-roll"
  // dynamic-id is optional
});
```

Trigger: `hlsMetadata["pre-roll.count"]` or `["post-roll.count"]` numeric, plus per-roll `{start, duration, skippable, adam-id, dynamic-slot.data-set-id}`.

#### `mediaUpNext`

```javascript
music.addEventListener('mediaUpNext', () => {
  // no payload
});
```

Trigger: `hlsMetadata["up-next.start"]` AND `["watched.time"]` are both numeric. Fires when the position enters the up-next window.

#### `player.hls.daterangeUpdated`

**Important:** the public event name is the literal string `"player.hls.daterangeUpdated"`. Subscribe with that exact string.

```javascript
music.addEventListener('player.hls.daterangeUpdated', (daterange) => {
  // daterange: {
  //   id: string,
  //   class: string,
  //   startDate: Date,
  //   endDate: Date,
  //   duration: number,
  //   plannedDuration: number,
  //   attr: { ID, CLASS, ...custom-attributes }
  // }
});
```

Sourced from HLS.js `DATERANGE_UPDATED`. Only the internal `HlsJsVideoPlayer` subscribes; audio streams (songs / stations) do not emit this event.

---

### Subscription / account

#### `eligibleForSubscribeView`

```javascript
music.addEventListener('eligibleForSubscribeView', ({ state, item }) => {
  // state: PlaybackStates, item: MediaItem
});
```

Fires when playback pauses on content requiring a subscription, for accounts eligible for the upsell view. Active subscribers are not eligible and never receive this event.

---

## Events Not Fired in Chrome

### Safari-only / WebKit-gated

These events depend on WebKit APIs absent from Chrome. Getters are gated behind `window.WebKitPlaybackTargetAvailabilityEvent`; Chrome simply never emits them.

| Event | Payload (source-verified) |
|---|---|
| `playbackTargetAvailableDidChange` | `{ hasAvailableTargets: boolean }` |
| `playbackTargetIsWirelessDidChange` | `{ isWireless: boolean }` |
| `audioTrackRemoved` | DOM `TrackEvent` (HTMLMediaElement native `removetrack` path — unused by the HLS.js extension path in Chrome) |
| `textTrackRemoved` | DOM `TrackEvent` (same as above) |

### Publish code exists but not triggered by Apple Music content

Events whose dispatch code path is wired up, but Apple Music's real content does not satisfy the trigger conditions in practice. Subscribing is valid, but listeners are unlikely to fire against live Apple Music streams.

| Event | Source-verified shape | Why it doesn't fire |
|---|---|---|
| `hlsLevelUpdated` | `{ level: number, bitrate: number, ... }` (published by `HlsJsVideoPlayer.handleLevelSwitched` → `_dispatcher.publish(ot.hlsLevelUpdated, …)`) | Apple Music streams expose single-variant asset URLs; in-stream ABR level switching is not used. Verified by CDP network throttle (50 kbps) and `mk.bitrate = 64 ↔ 256` toggling — no emission. Quality switches go through a full `webPlayback` re-fetch instead. |

### Dead code (enum-defined, no publish call in build)

Reachable via `addEventListener` but never dispatched in the current MusicKit JS build. Full-source search for `publish(...)` / `dispatchEvent(...)` and string-literal occurrences returns only the enum definition:

- `mediaContentComplete`
- `lyricsPlay`
- `lyricsStop`
- `queueItemForStartPosition`

---

## Document-Level Events

Events dispatched on `document` (not the MusicKit instance). Each is a plain DOM `Event` (not a `CustomEvent`); `event.detail` is `undefined`.

| Event name | Description |
|---|---|
| `musickitloaded` | MusicKit global becomes available |
| `musickitconfigured` | `MusicKit.configure()` has completed |
| `musickitwebcomponentsloaded` | Web Components module registered. **Requires the attribute `data-web-components=""` on the `musickit.js` `<script>` tag** — the loader early-returns otherwise. |

```html
<!-- Required for musickitwebcomponentsloaded to fire -->
<script src="https://js-cdn.music.apple.com/musickit/v3/musickit.js" data-web-components=""></script>
```

Listeners must be attached on `document` before `musickit.js` is evaluated.
