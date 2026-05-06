# MusicKit Global Namespace

Use the MusicKit namespace to configure MusicKit on the Web and access the singleton instance. It is also a global variable on the `window` object, and a namespace for other utils and enums.

## Methods

### configure

See [Getting Started: Configuring MusicKit on the Web](../../essentials/getting-started.md) for more information.

**Declaration:**
```typescript
configure(config: MusicKitConfiguration): Promise<MusicKitInstance>
```

**Parameters:**
- `config` **Required**
  - **Type:** `MusicKitConfiguration`

#### MusicKitConfiguration

The `MusicKitConfiguration` object supports the following properties:

- `developerToken` **Required**
  - **Type:** `String`
  - See: [Getting Started](../../essentials/getting-started.md)

- `app` **Required**
  - **Type:** `Object`
  - `app.name` **Required** - The name of your application during authorization
  - `app.build` *Optional* - Current build number or version
  - `app.icon` *Optional* - URL to the image (152px x 152px recommended)

- `bitrate` *Optional*
  - **Type:** `MusicKit.PlaybackBitrate`
  - Can be used to target a bit rate for playback

- `storefrontId` *Optional*
  - **Type:** `String`
  - Used for the `{{storefrontId}}` token in API paths

**Return Value:** Returns a Promise that resolves with the configured MusicKit Instance.

---

### getInstance

Access the configured MusicKit Instance singleton.

**Declaration:**
```typescript
getInstance(): MusicKitInstance
```

**Note:** `configure()` must have been called first. Otherwise returns `undefined`.

**Example:**
```javascript
const music = MusicKit.getInstance();
```

---

### formatArtworkURL

Takes an `artwork` object from Apple Music API responses and returns a usable image URL.

**Declaration:**
```typescript
formatArtworkURL(artwork: Object, width: Number, height: Number): String
```

**Parameters:**
- `artwork` **Required** - Artwork object from API response
- `width` *Optional* - Desired width (default: artwork.width)
- `height` *Optional* - Desired height (default: artwork.height)

**Return Value:** A URL string that can be used as an image source.

---

## Enums

### PlaybackBitrate

The playback bit rate of the music player.

- `MusicKit.PlaybackBitrate.HIGH` - 256 kbps
- `MusicKit.PlaybackBitrate.STANDARD` - 64 kbps

### PlaybackStates

The playback states of the music player.

| Value | Name | Description |
|-------|------|-------------|
| 0 | `none` | Player has not attempted to start playback |
| 1 | `loading` | Loading of MediaItem has begun |
| 2 | `playing` | Currently playing media |
| 3 | `paused` | Playback has been paused |
| 4 | `stopped` | Playback has been stopped |
| 5 | `ended` | Playback of MediaItem has ended |
| 6 | `seeking` | Player has started a seek operation |
| 8 | `waiting` | Playback is delayed pending another operation |
| 9 | `stalled` | Trying to fetch media data but not received yet |
| 10 | `completed` | Playback of all MediaItems in queue has ended |

**Note:** Value 7 is unused (gap in enum).

**State transitions by operation (runtime-observed on Chrome):**

- `changeToMediaAtIndex`: none(0) → playing(2) → waiting(8) → loading(1) → playing(2)
- `play()`: paused(3) → playing(2)
- `pause()`: playing(2) → paused(3)
- `seekToTime(n)` while paused: paused(3) → seeking(6) → paused(3)
- `stop()`: playing(2) → paused(3) → seeking(6) → stopped(4)
- `unauthorize()` while playing: waiting(8) → stopped(4)

### PlayerRepeatMode

Possible values for repeat mode.

- `MusicKit.PlayerRepeatMode.all` - Current queue will be repeated
- `MusicKit.PlayerRepeatMode.none` - No repeat mode
- `MusicKit.PlayerRepeatMode.one` - Current MediaItem will be repeated

### PlayerShuffleMode

Possible values for shuffle mode.

- `MusicKit.PlayerShuffleMode.off` - Queue will not be shuffled
- `MusicKit.PlayerShuffleMode.songs` - Queue will shuffle songs
