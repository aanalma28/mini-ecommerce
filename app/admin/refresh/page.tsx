import type { Metadata } from "next";

import { RefreshSession } from "@/components/auth/refresh-session";

export const metadata: Metadata = {
  title: "Memulihkan Sesi",
  robots: { index: false, follow: false },
};

export default async function RefreshPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const params = await searchParams;
  const candidate = typeof params.next === "string" ? params.next : null;
  const nextPath =
    candidate && candidate.startsWith("/admin") && !candidate.startsWith("//")
      ? candidate
      : "/admin";

  return <RefreshSession nextPath={nextPath} />;
}
