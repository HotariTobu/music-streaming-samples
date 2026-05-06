# MusicKitAPI and the Passthrough API Method

An instance of `MusicKitAPI` is available on configured MusicKit instances as the `api` property. The primary use is making requests to the [Apple Music API](https://developer.apple.com/documentation/applemusicapi).

The `api.music()` method handles:
- Appending the Developer Token (JWT) in the Authorization header
- Adding the Music User Token (MUT) for personalized requests
- Abstracting the user's storefront from URLs

## Method Signature

```javascript
async music(path, [queryParameters], [options: { fetchOptions }]) // ➜ Promise<results>
```

## Arguments

| Name | Type | Description |
|------|------|-------------|
| `path` | `String` | **Required** Path to Apple Music API endpoint with leading `/` |
| `queryParameters` | `Object` | *Optional* Query parameters for the request |
| `options` | `Object` | *Optional* Additional options |
| `options.fetchOptions` | `Object` | *Optional* Options passed to underlying `fetch()` |

### The `{{storefrontId}}` Path Token

When the user has authorized your app, `{{storefrontId}}` is replaced with the user's current storefront ID. Without authentication, it defaults to the configured `storefrontId` or `'us'`.

## Returns

- **Type:** `Promise<Object>`
- **Properties:**
  - `data` - Response body from Apple Music API

---

## Catalog Resources

### Search

**Endpoint:** `GET /v1/catalog/{storefront}/search`

#### Query Parameters

| Parameter | Type | Required | Default | Max | Description |
|-----------|------|----------|---------|-----|-------------|
| `term` | `string` | Yes | - | - | Search text with `+` replacing spaces (e.g., `james+brown`) |
| `types` | `[string]` | Yes | - | - | Resource types to search (see below) |
| `limit` | `integer` | No | 5 | **25** | Number of results per type |
| `offset` | `string` | No | - | - | Pagination offset |
| `l` | `string` | No | storefront default | - | Language tag for localization |
| `with` | `[string]` | No | - | - | Modifications (e.g., `topResults`) |

**Allowed `types` values:**
- `activities`
- `albums`
- `apple-curators`
- `artists`
- `curators`
- `music-videos`
- `playlists`
- `record-labels`
- `songs`
- `stations`

#### Example
```javascript
const queryParameters = {
  term: 'Taylor Swift',
  types: ['albums', 'artists', 'songs'],
  limit: 25,
  l: 'en-us'
};
await music.api.music('/v1/catalog/{{storefrontId}}/search', queryParameters);
```

#### Response Type: `SearchResponse`

---

### Albums

**Get Multiple Albums Endpoint:** `GET /v1/catalog/{storefront}/albums`

#### Query Parameters

| Parameter | Type | Required | Max | Description |
|-----------|------|----------|-----|-------------|
| `ids` | `[string]` | Yes | **100** | Album identifiers |
| `include` | `[string]` | No | - | Additional relationships to include |
| `l` | `string` | No | - | Language tag for localization |
| `extend` | `[string]` | No | - | Attribute extensions to apply |

#### Examples
```javascript
// Single album
const albumId = '123456789';
await music.api.music(`/v1/catalog/{{storefrontId}}/albums/${albumId}`);

// Multiple albums (max 100)
const queryParameters = { ids: ['123', '456', '789'] };
await music.api.music('/v1/catalog/{{storefrontId}}/albums', queryParameters);
```

#### Response Type: `AlbumsResponse`

---

### Songs

**Get Multiple Songs Endpoint:** `GET /v1/catalog/{storefront}/songs`

#### Query Parameters

| Parameter | Type | Required | Max | Description |
|-----------|------|----------|-----|-------------|
| `ids` | `[string]` | Yes | **300** | Song identifiers |
| `include` | `[string]` | No | - | Additional relationships to include |
| `l` | `string` | No | - | Language tag for localization |
| `extend` | `[string]` | No | - | Attribute extensions to apply |

#### Example
```javascript
const songId = '123456789';
await music.api.music(`/v1/catalog/{{storefrontId}}/songs/${songId}`);
```

#### Response Type: `SongsResponse`

---

### Playlists

**Get Playlist Endpoint:** `GET /v1/catalog/{storefront}/playlists/{id}`

#### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `include` | `[string]` | No | Relationships: `tracks`, `curator` |
| `l` | `string` | No | Language tag for localization |

**Get Playlist Tracks:** `GET /v1/catalog/{storefront}/playlists/{id}/tracks`

| Parameter | Type | Required | Default | Max | Description |
|-----------|------|----------|---------|-----|-------------|
| `limit` | `integer` | No | 25 | **100** | Number of tracks to return |
| `offset` | `integer` | No | 0 | - | Pagination offset |

#### Example
```javascript
const playlistId = 'pl.123456789';
await music.api.music(`/v1/catalog/{{storefrontId}}/playlists/${playlistId}`);

// Get tracks with pagination
await music.api.music(`/v1/catalog/{{storefrontId}}/playlists/${playlistId}/tracks`, {
  limit: 100,
  offset: 0
});
```

#### Response Type: `PlaylistsResponse`

---

### Artists

**Get Multiple Artists Endpoint:** `GET /v1/catalog/{storefront}/artists`

#### Query Parameters

| Parameter | Type | Required | Max | Description |
|-----------|------|----------|-----|-------------|
| `ids` | `[string]` | Yes | **25** | Artist identifiers |
| `include` | `[string]` | No | - | Relationships: `albums`, `songs`, `playlists`, `music-videos` |
| `l` | `string` | No | - | Language tag for localization |

#### Example
```javascript
const artistId = '123456789';
await music.api.music(`/v1/catalog/{{storefrontId}}/artists/${artistId}`);
```

#### Response Type: `ArtistsResponse`

---

### Charts

**Endpoint:** `GET /v1/catalog/{storefront}/charts`

#### Query Parameters

| Parameter | Type | Required | Default | Max | Description |
|-----------|------|----------|---------|-----|-------------|
| `types` | `[string]` | Yes | - | - | Chart types: `albums`, `songs`, `music-videos`, `playlists` |
| `limit` | `integer` | No | 20 | **200** | Number of chart entries |
| `genre` | `string` | No | - | Genre ID to filter charts |
| `l` | `string` | No | - | Language tag for localization |

#### Example
```javascript
const queryParameters = { types: ['songs', 'albums'], limit: 50, l: 'en-us' };
await music.api.music('/v1/catalog/{{storefrontId}}/charts', queryParameters);
```

#### Response Type: `ChartResponse`

---

## Personalized Content

> **Note:** These endpoints require user authorization (Music User Token).

### Library - Adding Content

**Endpoint:** `POST /v1/me/library`

#### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `ids` | `[string]` | Yes | Resource IDs to add (catalog IDs with type prefix) |

#### Example
```javascript
const playlistId = 'pl.23456789';
await music.api.music('/v1/me/library', { ids: [playlistId] }, {
  fetchOptions: { method: 'POST' }
});
```

---

### Library Albums

**Endpoint:** `GET /v1/me/library/albums`

| Parameter | Type | Required | Default | Max | Description |
|-----------|------|----------|---------|-----|-------------|
| `limit` | `integer` | No | 25 | **100** | Number of albums to return |
| `offset` | `integer` | No | 0 | - | Pagination offset |
| `include` | `[string]` | No | - | Relationships to include |

---

### Recommendations

**Endpoint:** `GET /v1/me/recommendations`

```javascript
await music.api.music('/v1/me/recommendations');
```

---

### Recently Played

**Endpoint:** `GET /v1/me/recent/played`

| Parameter | Type | Required | Default | Max | Description |
|-----------|------|----------|---------|-----|-------------|
| `limit` | `integer` | No | 10 | **10** | Number of items to return |
| `offset` | `integer` | No | 0 | - | Pagination offset |

```javascript
await music.api.music('/v1/me/recent/played', { limit: 10 });
```

---

### Heavy Rotation

**Endpoint:** `GET /v1/me/history/heavy-rotation`

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `limit` | `integer` | No | Number of items to return |
| `offset` | `string` | No | Pagination offset |

```javascript
await music.api.music('/v1/me/history/heavy-rotation');
```

---

## Storefronts

**Endpoint:** `GET /v1/storefronts`

| Parameter | Type | Required | Max | Description |
|-----------|------|----------|-----|-------------|
| `ids` | `[string]` | No | - | Storefront IDs (ISO 3166 alpha-2 codes) |
| `l` | `string` | No | - | Language tag for localization |

```javascript
// Get specific storefront
await music.api.music('/v1/storefronts/us');

// Get multiple storefronts
await music.api.music('/v1/storefronts', { ids: ['us', 'jp'] });
```

---

## Response Schemas

Actual response shapes observed from the Apple Music API via `api.music()`. All responses are wrapped in the `data` property of the resolved promise (i.e., `const { data } = await music.api.music(...)`).

### Search Response

Endpoint: `GET /v1/catalog/{storefront}/search`

```json
{
  "results": {
    "<type>": {
      "href": "/v1/catalog/jp/search?limit=1&term=Beatles&types=songs",
      "next": "/v1/catalog/jp/search?offset=1&term=Beatles&types=songs",
      "data": [
        {
          "id": "1441164738",
          "type": "songs",
          "href": "/v1/catalog/jp/songs/1441164738",
          "attributes": { "..." : "see Song Attributes" }
        }
      ]
    }
  },
  "meta": {
    "results": {
      "order": ["songs"],
      "rawOrder": ["songs"]
    }
  }
}
```

The `results` object keys match the requested `types` parameter (`songs`, `playlists`, etc.).

### Song Attributes

```json
{
  "albumName": "Help!",
  "artistName": "ビートルズ",
  "artwork": {
    "bgColor": "f6f6f6",
    "height": 3000,
    "width": 3000,
    "textColor1": "042437",
    "textColor2": "043048",
    "textColor3": "344e5d",
    "textColor4": "34586b",
    "url": "https://is1-ssl.mzstatic.com/image/thumb/.../{w}x{h}bb.jpg"
  },
  "composerName": "ジョン・レノン & ポール・マッカートニー",
  "discNumber": 1,
  "durationInMillis": 125667,
  "genreNames": ["ロック", "ミュージック"],
  "hasLyrics": true,
  "isAppleDigitalMaster": true,
  "isrc": "GBAYE0601477",
  "name": "イエスタデイ (2009 - Remaster)",
  "playParams": { "id": "1441164805", "kind": "song" },
  "previews": [
    { "url": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview.../....m4a" }
  ],
  "releaseDate": "1965-08-06",
  "trackNumber": 13,
  "url": "https://music.apple.com/jp/album/..."
}
```

**Note:** The `artwork.url` contains `{w}` and `{h}` placeholders that must be replaced with the desired dimensions (e.g., `200x200`).

### Songs by ID Response

Endpoint: `GET /v1/catalog/{storefront}/songs?ids=...`

```json
{
  "data": [
    {
      "id": "1441164805",
      "type": "songs",
      "href": "/v1/catalog/jp/songs/1441164805",
      "attributes": { "...": "see Song Attributes" },
      "relationships": {
        "albums": {
          "href": "/v1/catalog/jp/songs/1441164805/albums",
          "data": [{ "id": "1441164524", "type": "albums", "href": "..." }]
        },
        "artists": {
          "href": "/v1/catalog/jp/songs/1441164805/artists",
          "data": [{ "id": "136975", "type": "artists", "href": "..." }]
        }
      }
    }
  ]
}
```

### Playlist Attributes

```json
{
  "artwork": { "...": "same structure as Song artwork" },
  "curatorName": "Apple Music ポップ",
  "isChart": false,
  "lastModifiedDate": "2025-01-03T04:50:29Z",
  "name": "ポップ ヒッツ：2024年",
  "playParams": {
    "id": "pl.f2ced88c99434a1785a2e343c7e116da",
    "kind": "playlist",
    "versionHash": "562bbb..."
  },
  "playlistType": "editorial",
  "url": "https://music.apple.com/jp/playlist/..."
}
```

### Playlist Tracks Response

Endpoint: `GET /v1/catalog/{storefront}/playlists/{id}/tracks`

```json
{
  "next": "/v1/catalog/jp/playlists/{id}/tracks?offset=1",
  "data": [
    {
      "id": "1691699836",
      "type": "songs",
      "href": "/v1/catalog/jp/songs/1691699836",
      "attributes": { "...": "see Song Attributes" }
    }
  ]
}
```

### Storefront Response

Endpoint: `GET /v1/storefronts` or `GET /v1/me/storefront`

```json
{
  "data": [
    {
      "id": "jp",
      "type": "storefronts",
      "href": "/v1/storefronts/jp",
      "attributes": {
        "defaultLanguageTag": "ja",
        "explicitContentPolicy": "allowed",
        "name": "Japan",
        "supportedLanguageTags": ["ja", "en-US"]
      }
    }
  ]
}
```

### Account Response

Endpoint: `GET /v1/me/account?meta=subscription`

```json
{
  "data": [
    {
      "id": "me",
      "type": "accounts",
      "href": "/v1/me/account",
      "attributes": {
        "restrictions": {}
      }
    }
  ],
  "meta": {
    "subscription": {
      "active": true,
      "storefront": "jp"
    }
  }
}
```

### Library Playlists Response

Endpoint: `GET /v1/me/library/playlists`

```json
{
  "next": "/v1/me/library/playlists?offset=1",
  "data": [
    {
      "id": "p.aJe0MbxCEdxMOJa",
      "type": "library-playlists",
      "href": "/v1/me/library/playlists/p.aJe0MbxCEdxMOJa",
      "attributes": {
        "canEdit": true,
        "dateAdded": "1970-01-01T00:00:00Z",
        "hasCatalog": false,
        "isPublic": false,
        "lastModifiedDate": "2024-10-20T07:05:14Z",
        "name": "d-I",
        "playParams": {
          "id": "p.aJe0MbxCEdxMOJa",
          "isLibrary": true,
          "kind": "playlist"
        }
      }
    }
  ],
  "meta": {
    "total": 98
  }
}
```

**Note:** Library playlists do not include `artwork` by default. The `playParams.isLibrary` field distinguishes library items from catalog items.

### Library Playlist Tracks Response

Endpoint: `GET /v1/me/library/playlists/{id}/tracks`

```json
{
  "next": "/v1/me/library/playlists/{id}/tracks?offset=1",
  "data": [
    {
      "id": "i.JL1YX0NSbWYO4Gr",
      "type": "library-songs",
      "href": "/v1/me/library/songs/i.JL1YX0NSbWYO4Gr",
      "attributes": {
        "albumName": "...",
        "artistName": "...",
        "discNumber": 1,
        "durationInMillis": 235840,
        "genreNames": ["Soundtrack"],
        "hasLyrics": false,
        "name": "序曲 (I) (冒険のはじまり)",
        "playParams": {
          "id": "i.JL1YX0NSbWYO4Gr",
          "isLibrary": true,
          "kind": "song",
          "reporting": false
        },
        "trackNumber": 1
      }
    }
  ],
  "meta": {
    "total": 7
  }
}
```

**Note:** Library songs use `library-songs` type and `i.` prefixed IDs. They lack `artwork`, `previews`, `isrc`, and `url` fields present in catalog songs. Use `include: 'catalog'` parameter to get the associated catalog entry with full attributes.

### Pagination

Paginated responses include a `next` field with the URL for the next page. When no more pages exist, `next` is absent. Some responses include `meta.total` with the total count.

---

## HTTP Status Codes

| Code | Name | Description |
|------|------|-------------|
| 200 | OK | Request successful |
| 201 | Created | Creation request successful |
| 202 | Accepted | Modification request accepted (may not be complete) |
| 204 | No Content | Modification successful, no response body |
| 400 | Bad Request | Request malformed or invalid |
| 401 | Unauthorized | Developer token missing or invalid |
| 403 | Forbidden | Music user token invalid or incorrect authentication |
| 404 | Not Found | Requested resource doesn't exist |
| 405 | Method Not Allowed | HTTP method not supported for endpoint |
| 409 | Conflict | Conflict with current resource state |
| 413 | Payload Too Large | Request body too large |
| 414 | URI Too Long | Request URI too long |
| 429 | Too Many Requests | Rate limit exceeded (retry later) |
| 500 | Internal Server Error | Server error occurred |
| 501 | Not Implemented | Endpoint reserved for future use |
| 503 | Service Unavailable | Service temporarily unavailable |

---

## Rate Limiting

The Apple Music API limits requests per developer token within a time period. Exceeding the limit results in `429 Too Many Requests` errors. The limit resets automatically after the request rate decreases.

**Best practices:**
- Implement exponential backoff on 429 responses
- Cache responses when possible
- Use batch endpoints (e.g., multiple IDs) to reduce request count
