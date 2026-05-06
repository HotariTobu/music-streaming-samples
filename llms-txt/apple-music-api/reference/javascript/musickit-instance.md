# MusicKit Instance

The MusicKit instance is a singleton accessible via `MusicKit.configure()` or `MusicKit.getInstance()`.

## Properties

### api
- **Type:** `MusicKitAPI`
- Access to the passthrough API method for Apple Music API requests

### bitrate
- **Type:** `MusicKit.PlaybackBitrate`
- The target bit rate for playback (default: 256 kbps)

### currentPlaybackDuration
- **Type:** `Number` *read-only*
- Duration of the nowPlayingItem in seconds

### currentPlaybackProgress
- **Type:** `Number` *read-only*
- Progress percentage between 0 and 1

### currentPlaybackTime
- **Type:** `Number` *read-only*
- Current play head position in seconds

### currentPlaybackTimeRemaining
- **Type:** `Number` *read-only*
- Remaining playback time in seconds

### isAuthorized
- **Type:** `Boolean` *read-only*
- True after user successfully authorizes

### isPlaying
- **Type:** `Boolean` *read-only*
- Indicates if player is in playing state

### nowPlayingItem
- **Type:** `MediaItem` or `undefined` *read-only*
- Currently playing MediaItem from Queue

### nowPlayingItemIndex
- **Type:** `Number` *read-only*
- Index of nowPlayingItem in current Queue

### playbackRate
- **Type:** `Number`
- Speed of playback (default: 1.0). Supports values like 2.0 for double speed.

### playbackState
- **Type:** `MusicKit.PlaybackStates` *read-only*
- Current playback state
- See [PlaybackStates enum values](musickit.md#playbackstates) for numeric mappings

### previewOnly
- **Type:** `Boolean`
- Set to true to restrict to preview assets only
- When DRM is unsupported (e.g., Widevine unavailable), MusicKit automatically falls back to preview mode regardless of this setting

### queue
- **Type:** `Queue` *read-only*
- Current playback queue

### repeatMode
- **Type:** `MusicKit.PlayerRepeatMode`
- Control repeat behavior

### shuffleMode
- **Type:** `MusicKit.PlayerShuffleMode`
- Control shuffle behavior

### storefrontCountryCode
- **Type:** `String` *read-only*
- User's storefront ID (defaults to 'us')

### storefrontId
- **Type:** `String`
- Configured storefront ID
- Assigning a new value dispatches the `apiStorefrontChanged` event. (`storefrontIdentifierDidChange` fires for a different internal path and is not driven by this setter.)

### videoContainerElement
- **Type:** `HTMLElement` (container) or `undefined`
- Parent element that MusicKit injects `<video id="apple-music-video-player">` into when a music video is played. Supply a `<div>` or other block container — not a `<video>` itself.

### volume
- **Type:** `Number`
- Volume between 0 (muted) and 1 (loudest)

---

## Methods

### addEventListener
Listen to events on the MusicKit Instance.

```javascript
addEventListener(name: String, callback: Function, options?: Object): void
```

### authorize
Opens sign-in and authorization flow.

```javascript
authorize(): Promise<String | void>
```

Must be called inside a user-gesture handler (click, keydown, etc.); the authorization popup is blocked otherwise. The `authorizationStatusDidChange` / `authorizationStatusWillChange` events do **not** fire on the `notDetermined → authorized` transition — await the returned Promise to know when authorization completes.

### changeToMediaAtIndex
Begin playing MediaItem at specified index.

```javascript
changeToMediaAtIndex(index: Number): Promise<void>
```

### changeToMediaItem
Begin playing a specific MediaItem. Accepts a MediaItem object from `queue.items` or a catalog ID string.

```javascript
changeToMediaItem(descriptor: MediaItem | String): Promise<void>
```

### clearQueue
Clears the queue of MediaItems. After clearing, `queue.length` is 0 and `queue.isEmpty` is true.

```javascript
clearQueue(): Promise<Queue>
```

### mute / unmute
Control audio muting. `mute()` sets volume to 0, `unmute()` restores to previous volume (default 1).

```javascript
mute(): void
unmute(): Promise<void>
```

### pause
Pause playback.

```javascript
pause(): void
```

### play
Initiate playback.

```javascript
play(): void
```

### playAt
Insert MediaItem(s) at the specified position in the queue (before the current item at that index).

```javascript
playAt(position: Number, options: QueueOptions): Promise<Queue | void>
```

### playLater
Append MediaItem(s) to the end of the queue.

```javascript
playLater(options: QueueOptions): Promise<Queue | void>
```

### playNext
Insert MediaItem(s) into the queue immediately after `nowPlayingItem`.

```javascript
playNext(options: QueueOptions, clear?: Boolean): Promise<Queue | void>
```

### removeEventListener
Remove event listener.

```javascript
removeEventListener(name: String, callback: Function): void
```

### seekBackward / seekForward
Seek the play head backward or forward by a predetermined number of seconds (~15s backward, ~30s forward).

```javascript
seekBackward(): Promise<void>
seekForward(): Promise<void>
```

### seekToTime
Set play head to specified time.

```javascript
seekToTime(time: Number): Promise<void>
```

### setQueue
Set current playback queue.

```javascript
setQueue(options: QueueOptions): Promise<Queue | void>
```

### skipToNextItem / skipToPreviousItem
Navigate queue items. Advances or rewinds `nowPlayingItemIndex` by one.

```javascript
skipToNextItem(): Promise<void>
skipToPreviousItem(): Promise<void>
```

### stop
Stop currently playing item.

```javascript
stop(): Promise<void>
```

### unauthorize
Revoke user authorization.

```javascript
unauthorize(): Promise<void>
```
