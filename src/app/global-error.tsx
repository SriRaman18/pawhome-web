"use client";

/**
 * Last-resort error screen, used only when the root layout itself fails.
 * It replaces the whole document, so it can't rely on the MUI theme or providers:
 * plain HTML with inline styles.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en-IN">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "system-ui, sans-serif",
          background: "#FBF8F4",
          color: "#2B2622",
          textAlign: "center",
          padding: 24,
        }}
      >
        <main>
          <h1 style={{ fontSize: 28 }}>PawHome is having trouble</h1>
          <p style={{ color: "#6B625B" }}>Something went wrong while loading the site. Please try again.</p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              marginTop: 16,
              padding: "10px 24px",
              borderRadius: 999,
              border: "none",
              background: "#B5532E",
              color: "#fff",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
