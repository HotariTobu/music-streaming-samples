import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import z from "zod";

interface MusicKitContextValue {
  musicKit: MusicKit.MusicKitInstance | null;
  isAuthorized: boolean;
  configurationError: Error | null;
}

const MusicKitContext = createContext<MusicKitContextValue | null>(null);

const APP_NAME = "Apple Music Sample";
const APP_BUILD = "1.0.0";
const TOKEN_CHECK_INTERVAL = 1000 * 60;
// const TOKEN_CHECK_INTERVAL = 1000 * 60 * 5; // 5 minute
const TOKEN_THRESHOLD = TOKEN_CHECK_INTERVAL * 2

const RESTORE_STATE_KEY = "musickit_restore_state";

const restoreStateSchema = z.object({
  volume: z.number().min(0).max(1),
  songIds: z.array(z.string()),
  queuePosition: z.number().int().nonnegative(),
  currentTime: z.number().nonnegative(),
  shouldResume: z.boolean(),
});

const getTokenResponseSchema = z.union([
  z.object({
    token: z.string(),
    expiresAt: z.iso.datetime().transform(s => new Date(s))
  }),
  z.object({
    error: z.string()
  })
])

export function MusicKitProvider({ children }: { children: ReactNode }) {
  const [musicKit, setMusicKit] = useState<MusicKit.MusicKitInstance | null>(null);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [configurationError, setConfigurationError] = useState<Error | null>(null);

  const ref = useRef({
    tokenExpiresAt: new Date(),
    isReconfigurationRequired: false,
    isReconfiguring: false,
  });

  const configure = useCallback(async () => {
    console.log("[MusicKit] Configuring...");
    try {
      const { token, expiresAt } = await fetchToken();
      console.log("[MusicKit] Token fetched, expires:", expiresAt.toISOString());

      const musicKit = await window.MusicKit.configure({
        developerToken: token,
        app: { name: APP_NAME, build: APP_BUILD },
      })

      setMusicKit(musicKit);
      setIsAuthorized(musicKit.isAuthorized);
      setConfigurationError(null)

      ref.current.tokenExpiresAt = expiresAt

      console.log("[MusicKit] Configured successfully");

      // Restore state if saved from previous session
      const savedState = localStorage.getItem(RESTORE_STATE_KEY);
      if (savedState) {
        localStorage.removeItem(RESTORE_STATE_KEY);
        const state = restoreStateSchema.parse(JSON.parse(savedState));
        console.log("[MusicKit] Restoring state:", state);

        if (state.songIds.length > 0) {
          musicKit.volume = state.volume;
          await musicKit.setQueue({ songs: state.songIds });
          await musicKit.changeToMediaAtIndex(state.queuePosition);
          await musicKit.seekToTime(state.currentTime);
          if (state.shouldResume) {
            await musicKit.play();
          }
          console.log("[MusicKit] State restored");
        }
      }

      return musicKit

    } catch (err) {
      setMusicKit(null)
      setIsAuthorized(false)
      setConfigurationError(err instanceof Error ? err : new Error("Unexpected error"));

      ref.current.tokenExpiresAt = new Date()

      console.error("[MusicKit] Configuration failed:", err);
      throw err
    }
  }, [])

  const reconfigure = useCallback((shouldResume: boolean) => {
    console.log("[MusicKit] Reconfiguring via reload...");
    if (!musicKit) {
      throw new Error("MusicKit not configured")
    }

    const queueItems = musicKit.queue?.items ?? [];
    const restoreState: z.infer<typeof restoreStateSchema> = {
      volume: musicKit.volume ?? 1,
      songIds: queueItems
        .filter((item) => item.type === "songs" || item.type === "song")
        .map((item) => item.id),
      queuePosition: musicKit.queue?.position ?? 0,
      currentTime: Math.max(0, musicKit.currentPlaybackTime ?? 0),
      shouldResume,
    };

    console.log("[MusicKit] Saving state for restore:", restoreState);
    localStorage.setItem(RESTORE_STATE_KEY, JSON.stringify(restoreState));

    location.reload();
  }, [musicKit]);

  useEffect(() => {
    document.addEventListener("credentialconfigured", configure);
    return () => document.removeEventListener("credentialconfigured", configure)
  }, [configure])

  useEffect(() => {
    console.log("[MusicKit] Reconfigure trigger registration", musicKit)
    if (!musicKit) return

    const triggerReconfigure = ({ state }: { state: MusicKit.PlaybackStates }) => {
      const { isReconfigurationRequired, isReconfiguring } = ref.current
      if (!isReconfigurationRequired || isReconfiguring) return;

      ref.current.isReconfiguring = true

      switch (state) {
        case MusicKit.PlaybackStates.ended:
          musicKit.pause();
          break;

        case MusicKit.PlaybackStates.loading:
        case MusicKit.PlaybackStates.playing:
        case MusicKit.PlaybackStates.seeking:
        case MusicKit.PlaybackStates.waiting:
        case MusicKit.PlaybackStates.stalled:
          ref.current.isReconfiguring = false
          return
      }

      console.log("[MusicKit] Triggering reconfigure, state:", state);
      reconfigure(state === MusicKit.PlaybackStates.ended);
    }

    musicKit.addEventListener("playbackStateWillChange", triggerReconfigure);
    return () => musicKit.removeEventListener("playbackStateWillChange", triggerReconfigure)
  }, [musicKit, reconfigure])

  useEffect(() => {
    console.log("[MusicKit] Authorization listener registration", musicKit)
    if (!musicKit) return

    const setAuthorizationStatus = () => {
      console.log("[MusicKit] Authorization changed", musicKit.isAuthorized)
      setIsAuthorized(musicKit.isAuthorized);
    }

    musicKit.addEventListener("authorizationStatusDidChange", setAuthorizationStatus);
    return () => musicKit.removeEventListener("authorizationStatusDidChange", setAuthorizationStatus)
  }, [musicKit])

  useEffect(() => {
    console.log("[MusicKit] Token refresh polling", musicKit, TOKEN_CHECK_INTERVAL)
    if (!musicKit) return

    const checkAndRefresh = () => {
      const playingStateSet = new Set([
        MusicKit.PlaybackStates.loading,
        MusicKit.PlaybackStates.playing,
        MusicKit.PlaybackStates.seeking,
        MusicKit.PlaybackStates.waiting,
        MusicKit.PlaybackStates.stalled,
      ])

      const { tokenExpiresAt } = ref.current
      const lifetime = tokenExpiresAt.getTime() - new Date().getTime();
      if (lifetime > TOKEN_THRESHOLD) {
        return
      }

      if (playingStateSet.has(musicKit.playbackState)) {
        console.log("[MusicKit] Token refresh queued (playing)");
        ref.current.isReconfigurationRequired = true
      } else {
        console.log("[MusicKit] Token refresh now");
        reconfigure(false);
      }
    };

    const interval = setInterval(checkAndRefresh, TOKEN_CHECK_INTERVAL);
    return () => clearInterval(interval);
  }, [musicKit, reconfigure]);

  const value: MusicKitContextValue = {
    musicKit,
    isAuthorized,
    configurationError,
  };

  return (
    <MusicKitContext.Provider value={value}>
      {children}
    </MusicKitContext.Provider>
  );
}

export function useMusicKit() {
  const context = useContext(MusicKitContext);
  if (!context) {
    throw new Error("useMusicKit must be used within a MusicKitProvider");
  }
  return context;
}

async function fetchToken() {
  const res = await fetch("/api/token", { cache: "no-store" });

  const rawData = await res.json()
  const parseResult = getTokenResponseSchema.safeParse(rawData)

  if (!parseResult.success) {
    const details = JSON.stringify({
      status: res.status,
      parseError: parseResult.error
    })
    throw new Error(`Failed to fetch token: ${details}`)
  }

  const { data } = parseResult

  if ("error" in data) {
    throw new Error(data.error)
  }

  return data
}
