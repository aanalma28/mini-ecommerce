"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="id">
      <body>
        <main
          style={{
            alignItems: "center",
            display: "flex",
            justifyContent: "center",
            minHeight: "100dvh",
            padding: "2rem",
            textAlign: "center",
          }}
        >
          <div style={{ maxWidth: "28rem" }}>
            <h1 style={{ fontSize: "1.5rem", fontWeight: 600 }}>Terjadi kesalahan</h1>
            <p style={{ marginTop: "0.5rem" }}>
              Aplikasi tidak dapat memuat halaman ini. Coba muat ulang.
            </p>
            <button
              type="button"
              onClick={reset}
              style={{
                cursor: "pointer",
                marginTop: "1.5rem",
                padding: "0.625rem 1rem",
                borderRadius: "0.5rem",
                border: "1px solid currentColor",
                background: "transparent",
              }}
            >
              Coba lagi
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
