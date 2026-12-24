import { useEffect } from "react";
import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";
import { TooltipProvider } from "~/components/ui/tooltip";
import {
  THEME_COLOR_DARK,
  THEME_COLOR_LIGHT,
  registerServiceWorker,
} from "~/lib/register-sw";
import type { Route } from "./+types/root";
import "./app.css";

// have to import it via google fonts bc fontsource will not render the font correctly on chrome
export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Fredoka:wght@300..700&family=Noto+Color+Emoji&display=swap",
  },
  { rel: "manifest", href: "/manifest.webmanifest" },
  { rel: "icon", href: "/favicon.ico", sizes: "any" },
  { rel: "icon", type: "image/png", href: "/favicon-192.png", sizes: "192x192" },
  { rel: "icon", type: "image/png", href: "/favicon.png", sizes: "512x512" },
  { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>TwoDue</title>
        <meta
          name="description"
          content="Do your things, see stupid things"
        />
        <meta name="theme-color" content={THEME_COLOR_LIGHT} />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="TwoDue" />
        <Meta />
        <Links />
        {/* Apply saved theme and theme-color before paint to avoid flashing */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var raw=localStorage.getItem("twodue:v1");var theme="system";if(raw){var parsed=JSON.parse(raw);if(parsed&&parsed.preferences&&parsed.preferences.theme){theme=parsed.preferences.theme;}}var isDark=theme==="dark"||(theme==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);if(isDark){document.documentElement.classList.add("dark");}else{document.documentElement.classList.remove("dark");}var meta=document.querySelector('meta[name="theme-color"]');if(meta){meta.setAttribute("content",isDark?"${THEME_COLOR_DARK}":"${THEME_COLOR_LIGHT}");}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-screen bg-background text-foreground">
        <TooltipProvider>{children}</TooltipProvider>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  useEffect(() => {
    registerServiceWorker();
  }, []);

  return <Outlet />;
}

export function HydrateFallback() {
  return (
    <div className="flex h-screen flex-col bg-background">
      <div className="flex h-16 items-center gap-3 border-b px-4">
        <div className="h-9 w-9 animate-pulse rounded-full bg-muted" />
        <div className="h-6 w-28 animate-pulse rounded-md bg-muted" />
      </div>
      <div className="flex flex-1 gap-4 p-6">
        <div className="hidden h-72 w-56 animate-pulse rounded-2xl bg-muted/70 md:block" />
        <div className="h-80 w-80 animate-pulse rounded-2xl bg-muted/80" />
        <div className="hidden h-64 w-80 animate-pulse rounded-2xl bg-muted/60 sm:block" />
      </div>
    </div>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Oops!";
  let details = "An unexpected error occurred.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : "Error";
    details =
      error.status === 404
        ? "The requested page could not be found."
        : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main className="container mx-auto p-6 pt-16">
      <h1 className="text-2xl font-bold">{message}</h1>
      <p className="mt-2 text-muted-foreground">{details}</p>
      {stack && (
        <pre className="mt-4 w-full overflow-x-auto rounded-lg bg-muted p-4 text-xs">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}
