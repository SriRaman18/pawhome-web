"use client";

import Box from "@mui/material/Box";
import type { ReactNode } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { FocusedHeader } from "@/components/layout/FocusedHeader";
import { listingLinks } from "@/lib/listings";

/**
 * The design's "focused task" layout for creating and editing a listing: a slim header
 * with a way back and the logo, no site navigation and no footer, 896px wide.
 * "(listing-editor)" is a route group, so it doesn't appear in the URL.
 */
export default function ListingEditorLayout({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <FocusedHeader backHref={listingLinks.list} backLabel="Back to my listings" />
      <Box component="main" id="main-content" sx={{ flex: 1 }}>
        <RequireAuth>{children}</RequireAuth>
      </Box>
    </Box>
  );
}
