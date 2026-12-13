"use client";

import Box from "@mui/material/Box";
import type { ReactNode } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";

/**
 * "Apply to adopt" uses the design's focused layout (no site navigation, no footer).
 * The page draws its own header, because the back link names the cat.
 * Guests are sent to log in and brought back here afterwards.
 */
export default function ApplyLayout({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <RequireAuth>{children}</RequireAuth>
    </Box>
  );
}
