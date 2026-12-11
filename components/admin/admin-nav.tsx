"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const SELLER_ITEMS = [
  { href: "/admin/dashboard", label: "Dashboard" },
  { href: "/admin/products", label: "Produk" },
  { href: "/admin/pesanan", label: "Pesanan" },
  { href: "/admin/pengaturan", label: "Pengaturan" },
];

const SUPERADMIN_ITEMS = [
  { href: "/admin/superadmin", label: "Dashboard" },
  { href: "/admin/superadmin/toko", label: "Toko" },
];

export function AdminNav({ role }: { role: "seller" | "superadmin" }) {
  const pathname = usePathname();
  const items = role === "seller" ? SELLER_ITEMS : SUPERADMIN_ITEMS;

  return (
    <nav className="border-b bg-background" aria-label="Navigasi admin">
      <div className="mx-auto flex w-full max-w-5xl gap-1 overflow-x-auto px-4 sm:px-6">
        {items.map((item) => {
          const active =
            item.href === "/admin/superadmin"
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={
                active
                  ? "border-b-2 border-foreground px-3 py-2 text-sm font-medium text-foreground"
                  : "border-b-2 border-transparent px-3 py-2 text-sm text-muted-foreground hover:text-foreground"
              }
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
