import { expect, test } from "@playwright/test";

test.describe("header keamanan & SEO", () => {
  test("header global, CSP nonce admin, robots, sitemap, health", async ({ request }) => {
    const home = await request.get("/");
    const headers = home.headers();

    expect(headers["x-powered-by"]).toBeUndefined();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"]).toContain("camera=()");
    expect(headers["content-security-policy"]).toContain("default-src 'self'");
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");

    const login = await request.get("/admin/login");
    expect(login.status()).toBe(200);
    const loginCsp = login.headers()["content-security-policy"];
    expect(loginCsp).toContain("nonce-");
    expect(loginCsp).toContain("'strict-dynamic'");
    const nonceMatch = loginCsp.match(/'nonce-([^']+)'/);
    expect(nonceMatch?.[1]).toBeTruthy();

    const html = await login.text();
    expect(html).toContain(`nonce="${nonceMatch?.[1]}"`);

    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    const robotsText = await robots.text();
    expect(robotsText).toContain("Sitemap:");
    expect(robotsText).toContain("Disallow: /admin");

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain("<urlset");

    const health = await request.get("/api/health");
    expect([200, 503]).toContain(health.status());
    expect(health.headers()["cache-control"]).toBe("no-store");
    const healthBody = (await health.json()) as {
      status: string;
      checks: { database: string; storage: string };
    };
    expect(["ok", "degraded"]).toContain(healthBody.status);
    expect(["ok", "error", "not_configured"]).toContain(healthBody.checks.database);
    expect(["ok", "error", "not_configured"]).toContain(healthBody.checks.storage);

    const protectedPage = await request.get("/admin/dashboard", { maxRedirects: 0 });
    expect(protectedPage.status()).toBe(307);
    expect(protectedPage.headers()["location"]).toContain("/admin/login");
    expect(protectedPage.headers()["location"]).toContain("next=");
  });
});
