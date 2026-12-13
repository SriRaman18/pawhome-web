"use client";

import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import type { ReactNode } from "react";
import { AuthProvider } from "@/lib/auth/AuthProvider";
import { SavedCatsProvider } from "@/lib/favourites/SavedCatsProvider";
import { NotifyProvider } from "@/lib/notify/NotifyProvider";
import { theme } from "@/theme/theme";

/**
 * Client-side providers shared by every page: the MUI theme, toast messages,
 * the session, and the user's saved/own cats.
 * (The Emotion style cache for server rendering is added in layout.tsx.)
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <NotifyProvider>
        <AuthProvider>
          <SavedCatsProvider>{children}</SavedCatsProvider>
        </AuthProvider>
      </NotifyProvider>
    </ThemeProvider>
  );
}
