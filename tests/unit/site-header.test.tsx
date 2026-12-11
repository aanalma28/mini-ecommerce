import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CartProvider } from "@/lib/cart/context";

import { SiteHeader } from "@/components/site-header";

function renderHeader() {
  return render(
    <CartProvider>
      <SiteHeader />
    </CartProvider>,
  );
}

describe("SiteHeader", () => {
  it("menampilkan brand sebagai tautan beranda", () => {
    renderHeader();

    expect(screen.getByRole("link", { name: /mini e-commerce — beranda/i })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("menyediakan tombol keranjang yang dapat diakses", () => {
    renderHeader();

    expect(screen.getByRole("button", { name: /keranjang/i })).toBeInTheDocument();
  });
});
