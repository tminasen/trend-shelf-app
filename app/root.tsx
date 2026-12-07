import { useEffect } from "react";
import {
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";
import type { Route } from "./+types/root";
import stylesheet from "./app.css?url";
import { registerServiceWorker } from "./lib/pwa/register";

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&family=Noto+Sans+JP:wght@400;500;700&display=swap",
  },
  { rel: "stylesheet", href: stylesheet },
  // PWA（MTH-140）。Cloudflare Access の裏では、マニフェストを Cookie 付きで取らないと
  // ログイン画面へリダイレクトされて読めないため、crossorigin="use-credentials" を付ける。
  {
    rel: "manifest",
    href: "/manifest.webmanifest",
    crossOrigin: "use-credentials",
  },
  { rel: "icon", type: "image/png", sizes: "192x192", href: "/icons/icon-192.png" },
  { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#f7f6f2" />
        <meta name="apple-mobile-web-app-title" content="trend-shelf" />
        <Meta />
        <Links />
      </head>
      <body className="min-h-screen bg-bg-page text-text-primary font-sans antialiased">
        {children}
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

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "エラーが発生しました";
  let details = "予期しないエラーが発生しました。";

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "ページが見つかりません" : `エラー (${error.status})`;
    details =
      error.status === 404
        ? "指定されたページは見つかりませんでした。"
        : error.statusText || details;
  }

  return (
    <main className="mx-auto max-w-[760px] px-4 py-16">
      <h1 className="text-2xl font-bold text-text-primary">{message}</h1>
      <p className="mt-3 text-sm text-text-secondary">{details}</p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-accent-default hover:underline"
      >
        一覧に戻る
      </Link>
    </main>
  );
}
