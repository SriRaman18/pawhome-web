"use client";

import CloseIcon from "@mui/icons-material/CloseRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import { useId, type ReactNode } from "react";
import { color } from "@/theme/tokens";

const pill = { borderRadius: "999px", minHeight: 38, px: 2, fontSize: 13, lineHeight: "18px" } as const;

/**
 * Asks the user to confirm an important action (remove a listing, accept an application,
 * cancel an arrangement...), in the design's "consequence dialog" style: a title with a
 * close button, one paragraph saying what will happen, then "keep" and "do it" buttons.
 *
 * The parent runs the action and passes `isPending` / `error`, so the dialog stays open
 * and shows what went wrong.
 */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = "Go back",
  destructive = false,
  isPending = false,
  error,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  /** Red outlined confirm button, for actions that can't be undone. */
  destructive?: boolean;
  isPending?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const titleId = useId();
  const bodyId = useId();

  return (
    <Dialog
      open={open}
      // Don't close by clicking outside while the action is running.
      onClose={isPending ? undefined : onClose}
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      maxWidth="xs"
      fullWidth
      slotProps={{ paper: { sx: { p: 3, display: "flex", flexDirection: "column", gap: 2, maxWidth: 480 } } }}
    >
      <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 2 }}>
        <Typography id={titleId} variant="h5" component="h2">
          {title}
        </Typography>
        <IconButton
          aria-label="Close dialog"
          onClick={onClose}
          disabled={isPending}
          size="small"
          sx={{ color: color.textMuted, mt: -0.5, mr: -0.5 }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      <Box id={bodyId} sx={{ color: color.textMuted, fontSize: 16, lineHeight: "24px" }}>
        {children}
      </Box>

      {error && (
        <Alert severity="error" role="alert">
          {error}
        </Alert>
      )}

      <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: 1, pt: 0.5 }}>
        <Button
          variant="outlined"
          color="inherit"
          onClick={onClose}
          disabled={isPending}
          sx={{ ...pill, borderColor: color.borderStrong, bgcolor: color.white, "&:hover": { bgcolor: color.cream } }}
        >
          {cancelLabel}
        </Button>
        {destructive ? (
          <Button
            variant="outlined"
            color="error"
            onClick={onConfirm}
            loading={isPending}
            sx={{ ...pill, bgcolor: color.white, "&:hover": { bgcolor: color.errorContainer } }}
          >
            {confirmLabel}
          </Button>
        ) : (
          <Button variant="contained" onClick={onConfirm} loading={isPending} sx={pill}>
            {confirmLabel}
          </Button>
        )}
      </Box>
    </Dialog>
  );
}
