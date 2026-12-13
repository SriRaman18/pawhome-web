"use client";

import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import HighlightOffIcon from "@mui/icons-material/HighlightOffRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import Box from "@mui/material/Box";
import Snackbar from "@mui/material/Snackbar";
import { createContext, use, useCallback, useState, type ReactNode } from "react";
import { color } from "@/theme/tokens";

/**
 * Short, temporary messages at the bottom of the screen ("Profile saved",
 * "Could not remove listing…"), styled as the design's dark "ink" toasts.
 * For results of small actions only; anything the user must read or act on
 * belongs on the page itself.
 */

type Severity = "success" | "error" | "info" | "warning";
type Notice = { id: number; message: string; severity: Severity };
type Notify = (message: string, severity?: Severity) => void;

const NotifyContext = createContext<Notify | null>(null);

const ICONS: Record<Severity, ReactNode> = {
  success: <CheckCircleOutlineIcon sx={{ color: color.sageSoft }} />,
  error: <HighlightOffIcon sx={{ color: color.urgentContainer }} />,
  warning: <HighlightOffIcon sx={{ color: color.warningContainer }} />,
  info: <InfoOutlinedIcon sx={{ color: color.ivory }} />,
};

export function NotifyProvider({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<Notice | null>(null);

  const notify = useCallback<Notify>((message, severity = "success") => {
    setNotice({ id: Date.now(), message, severity });
  }, []);

  const close = useCallback(() => setNotice(null), []);
  const isError = notice?.severity === "error" || notice?.severity === "warning";

  return (
    <NotifyContext value={notify}>
      {children}
      <Snackbar
        key={notice?.id}
        open={notice !== null}
        autoHideDuration={isError ? 6000 : 3500}
        onClose={(_event, reason) => {
          if (reason !== "clickaway") close();
        }}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        {notice ? (
          <Box
            // Errors interrupt screen readers; confirmations wait politely.
            role={isError ? "alert" : "status"}
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              maxWidth: 560,
              px: 2,
              py: 1.75,
              borderRadius: "20px",
              bgcolor: color.charcoal,
              color: color.ivory,
              fontSize: 16,
              lineHeight: "24px",
              boxShadow: "0 4px 12px rgba(43, 39, 36, 0.16)",
              "& svg": { fontSize: 22, flexShrink: 0 },
            }}
          >
            {ICONS[notice.severity]}
            {notice.message}
          </Box>
        ) : undefined}
      </Snackbar>
    </NotifyContext>
  );
}

export function useNotify(): Notify {
  const notify = use(NotifyContext);
  if (!notify) {
    throw new Error("useNotify must be used inside <NotifyProvider>");
  }
  return notify;
}
