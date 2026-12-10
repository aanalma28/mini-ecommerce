import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SiteHeader } from "@/components/site-header";

describe("SiteHeader", () => {
  it("menampilkan brand sebagai tautan beranda", () => {
    render(<SiteHeader />);

    expect(screen.getByRole("link", { name: /mini e-commerce — beranda/i })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("menyediakan tautan keranjang yang dapat diakses", () => {
    render(<SiteHeader />);

    expect(screen.getByRole("link", { name: /keranjang/i })).toHaveAttribute("href", "/cart");
  });
});
