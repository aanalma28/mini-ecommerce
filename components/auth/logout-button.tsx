"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";

export function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);

    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/admin/login");
      router.refresh();
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="gap-2"
      onClick={handleLogout}
      disabled={loading}
      aria-label="Keluar"
    >
      <LogOut className="size-4" aria-hidden="true" />
      <span className="hidden sm:inline">{loading ? "Keluar…" : "Keluar"}</span>
    </Button>
  );
}
