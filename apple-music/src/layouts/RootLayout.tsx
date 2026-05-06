import { Outlet, Link, useLocation } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CredentialsForm } from "@/components/CredentialsForm";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useMusicKit } from "@/contexts/MusicKitContext";
import {
  Music,
  Search,
  BarChart3,
  Library,
  Headphones,
  Lock,
  AlertTriangle,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import z from "zod";
import { useEffect } from "react";

const navItems: {
  to: string;
  label: string;
  icon: React.ReactNode;
  requiresAuth?: boolean;
}[] = [
  { to: "/search/songs", label: "Search", icon: <Search className="h-4 w-4" /> },
  { to: "/charts/songs", label: "Charts", icon: <BarChart3 className="h-4 w-4" /> },
  {
    to: "/library/songs",
    label: "Library",
    icon: <Library className="h-4 w-4" />,
    requiresAuth: true,
  },
  { to: "/player", label: "Player", icon: <Headphones className="h-4 w-4" /> },
];

const getCredentialResponseSchema = z.object({
  configured: z.boolean()
})

export function RootLayout() {
  const {
    data: isCredentialConfigured,
    error: credentialError,
    isLoading: isCredentialLoading,
  } = useQuery({
    queryKey: ["/api/credentials"],
    queryFn: async ({queryKey}) => {
      const res = await fetch(queryKey[0]!)
      if (!res.ok) {
        throw new Error(`Failed to fetch credential: ${res.status}`)
      }

      const rawData = await res.json()
      const data = getCredentialResponseSchema.parse(rawData)
      return data.configured
    },
  })

  useEffect(() => {
    if (!isCredentialConfigured) {
      return
    }

    document.dispatchEvent(new Event("credentialconfigured"))
  }, [isCredentialConfigured])

  const { musicKit, isAuthorized, configurationError } =
    useMusicKit();
  const location = useLocation();

  const error = credentialError ?? configurationError

  const handleAuthorizeButtonClick = async () => {
    if (!musicKit) {
      console.warn("[MusicKit] Authorization skipped due no kit instance")
      return
    }

    try {
      await musicKit.authorize();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      const isCancellation = errorMessage.includes("AUTHORIZATION_ERROR") ||
                             errorMessage.includes("Unauthorized") ||
                             errorMessage.includes("cancelled") ||
                             errorMessage.includes("canceled");

      if (isCancellation) {
        console.log("[MusicKit] Authorization canceled by user")
        return;
      }

      console.error("[MusicKit] Authorization failed", err)
    }
  }

  if (isCredentialLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>
        <div className="text-center">
          <Music className="h-16 w-16 mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading credentials...</p>
        </div>
      </div>
    );
  }

  // Not configured - show credentials form
  if (!isCredentialConfigured) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-lg">
          <div className="absolute top-4 right-4">
            <ThemeToggle />
          </div>
          <div className="text-center mb-8">
            <Music className="h-16 w-16 mx-auto mb-4 text-primary" />
            <h1 className="text-3xl font-bold text-foreground mb-2">
              Apple Music API
            </h1>
            <p className="text-muted-foreground">
              Enter your Apple Developer credentials to get started
            </p>
          </div>
          <CredentialsForm />
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="bg-destructive/10 border-destructive/20 max-w-md text-center">
          <CardContent className="pt-6">
            <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-destructive" />
            <h2 className="text-xl font-bold text-destructive mb-2">Error</h2>
            <p className="text-muted-foreground">{error.message}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link to="/search/songs" className="flex items-center gap-3">
              <Music className="h-6 w-6 text-primary" />
              <div>
                <h1 className="font-bold text-lg">Apple Music API</h1>
                <p className="text-xs text-muted-foreground">
                  MusicKit JS Sample
                </p>
              </div>
            </Link>

            {/* Right side controls */}
            <div className="flex items-center gap-4">
              <ThemeToggle />
              <div className="flex items-center gap-2">
                <span
                  className={`w-2 h-2 rounded-full ${isAuthorized ? "bg-green-500" : "bg-amber-500"}`}
                />
                <span className="text-sm text-muted-foreground">
                  {isAuthorized ? "Authorized" : "Not Authorized"}
                </span>
              </div>
              {!isAuthorized && (
                <Button
                  onClick={handleAuthorizeButtonClick}
                  size="sm"
                  className="bg-gradient-to-r from-pink-500 to-red-500 hover:from-pink-600 hover:to-red-600 text-white"
                >
                  Authorize
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="sticky top-[73px] z-40 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex gap-1 py-2 overflow-x-auto">
            {navItems.map(({ to, label, icon, requiresAuth }) => {
              const isActive = location.pathname.startsWith(to.split("/").slice(0, 2).join("/"));
              return (
                <Button
                  key={to}
                  variant={isActive ? "secondary" : "ghost"}
                  asChild
                  className="whitespace-nowrap"
                >
                  <Link to={to}>
                    <span>{icon}</span>
                    {label}
                    {requiresAuth && !isAuthorized && (
                      <Lock className="h-3 w-3 text-amber-500" />
                    )}
                  </Link>
                </Button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-6">
        <Outlet />

        {/* API Features Info */}
        <Card className="mt-6">
          <CardContent className="py-4">
            <div className="flex flex-wrap gap-4 text-sm">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-500" />
                <span className="text-foreground">Public API (No Auth)</span>
                <span className="text-muted-foreground">Search, Charts</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span className="text-foreground">User API (Auth Required)</span>
                <span className="text-muted-foreground">
                  Library, Playlists, Recent
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-pink-500" />
                <span className="text-foreground">Playback</span>
                <span className="text-muted-foreground">
                  Preview (30s) or Full (with subscription)
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-6 mt-8">
        <div className="max-w-6xl mx-auto px-4 text-center text-muted-foreground text-sm">
          <p>Apple Music API Sample with MusicKit JS v3</p>
          <p className="mt-1">
            <a
              href="https://developer.apple.com/documentation/musickitjs"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:text-primary/80"
            >
              MusicKit JS Documentation
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
