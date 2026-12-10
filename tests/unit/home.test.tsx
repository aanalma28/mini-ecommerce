import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import HomePage from "@/app/(store)/page";

describe("HomePage", () => {
  it("menampilkan heading utama dan CTA katalog", () => {
    render(<HomePage />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /belanja cepat/i,
      }),
    ).toBeInTheDocument();

    expect(screen.getByRole("link", { name: /lihat katalog/i })).toHaveAttribute(
      "href",
      "#katalog",
    );
  });

  it("menampilkan tiga langkah checkout", () => {
    render(<HomePage />);

    expect(screen.getByRole("heading", { name: /tiga langkah/i })).toBeInTheDocument();
    expect(screen.getByText("Pilih produk")).toBeInTheDocument();
    expect(screen.getByText("Isi data singkat")).toBeInTheDocument();
    expect(screen.getByText("Kirim pesanan")).toBeInTheDocument();
  });
});
