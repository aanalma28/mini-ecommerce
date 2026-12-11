import { NextResponse, type NextRequest } from "next/server";

import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/auth/constants";
import { verifyAccessToken, type AccessTokenClaims } from "@/lib/auth/jwt";

const isDev = process.env.NODE_ENV !== "production";

function dashboardFor(role: AccessTokenClaims["role"]): string {
  return role === "superadmin" ? "/admin/superadmin" : "/admin/dashboard";
}

function adminCsp(nonce: string): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() ?? "";
  const isHttps = appUrl.startsWith("https://") || process.env.VERCEL === "1";
  let supabaseOrigin = "";
  let supabaseSocketOrigin = "";

  if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
    try {
      const url = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
      supabaseOrigin = url.origin;
      supabaseSocketOrigin = `wss://${url.host}`;
    } catch {
      // Env tidak valid; CSP tetap aman tanpa origin Supabase.
    }
  }

  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${supabaseOrigin}`,
    "font-src 'self' data:",
    `connect-src 'self' ${supabaseOrigin} ${supabaseSocketOrigin}${isDev ? " ws://127.0.0.1:* ws://localhost:* http://127.0.0.1:* http://localhost:*" : ""}`,
    "media-src 'self'",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isHttps ? ["upgrade-insecure-requests"] : []),
  ]
    .map((directive) => directive.replace(/\s+/g, " ").trim())
    .join("; ");
}

function withCsp(response: NextResponse, csp: string): NextResponse {
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");

  return response;
}

function nextWithNonce(request: NextRequest, nonce: string, csp: string): NextResponse {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });

  return withCsp(response, csp);
}

function redirectTo(request: NextRequest, path: string, csp: string, next?: string): NextResponse {
  const url = new URL(path, request.url);

  if (next) {
    url.searchParams.set("next", next);
  }

  return withCsp(NextResponse.redirect(url), csp);
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  const isLogin = pathname === "/admin/login";
  const isRefresh = pathname === "/admin/refresh";
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = adminCsp(nonce);
  const next = () => nextWithNonce(request, nonce, csp);

  let claims: AccessTokenClaims | null = null;

  if (accessToken) {
    try {
      claims = await verifyAccessToken(accessToken);
    } catch {
      claims = null;
    }
  }

  if (isRefresh) {
    return next();
  }

  if (isLogin) {
    return claims ? redirectTo(request, dashboardFor(claims.role), csp) : next();
  }

  if (!claims) {
    const nextPath = `${pathname}${search}`;

    if (refreshToken) {
      return redirectTo(request, "/admin/refresh", csp, nextPath);
    }

    return redirectTo(request, "/admin/login", csp, nextPath);
  }

  if (pathname.startsWith("/admin/superadmin") && claims.role !== "superadmin") {
    return redirectTo(request, "/admin/dashboard", csp);
  }

  if (pathname === "/admin/dashboard" && claims.role === "superadmin") {
    return redirectTo(request, "/admin/superadmin", csp);
  }

  if (pathname === "/admin" || pathname === "/admin/") {
    return redirectTo(request, dashboardFor(claims.role), csp);
  }

  return next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
