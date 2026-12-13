"use client";

import CloudOffIcon from "@mui/icons-material/CloudOff";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutlineRounded";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import type { ReactNode } from "react";
import { isRetryable, type AppError } from "@/lib/api/errors";

type Variant = {
  icon: ReactNode;
  title: string;
  description: string;
};

/** Default wording per error kind. Screens can override the title and description. */
function variantFor(error: AppError | null): Variant {
  switch (error?.kind) {
    case "network":
      return { icon: <CloudOffIcon />, title: "You seem to be offline", description: error.message };
    case "not_found":
      return {
        icon: <SearchOffIcon />,
        title: "Not found",
        description: "This page or item doesn't exist, was removed, or is no longer available.",
      };
    case "forbidden":
      return {
        icon: <LockOutlinedIcon />,
        title: "Access denied",
        description: "You don't have permission to view this.",
      };
    default:
      return {
        icon: <ErrorOutlineIcon />,
        title: "Something went wrong",
        description: error?.message ?? "Please try again.",
      };
  }
}

/**
 * A full error panel for a page or section that failed to load.
 * Shows "Try again" for temporary problems when `onRetry` is given.
 */
export function ErrorState({
  error,
  title,
  description,
  onRetry,
  action,
}: {
  error: AppError | null;
  title?: string;
  description?: string;
  onRetry?: () => void;
  action?: ReactNode;
}) {
  const variant = variantFor(error);
  const canRetry = onRetry && (!error || isRetryable(error));

  return (
    <Box role="alert" sx={{ textAlign: "center", py: 6, px: 3 }}>
      <Box sx={{ color: "text.secondary", mb: 1.5, "& svg": { fontSize: 48 } }} aria-hidden>
        {variant.icon}
      </Box>
      <Typography variant="h4" component="h2" gutterBottom>
        {title ?? variant.title}
      </Typography>
      <Typography color="text.secondary" sx={{ maxWidth: 480, mx: "auto" }}>
        {description ?? variant.description}
      </Typography>
      <Box sx={{ mt: 3, display: "flex", gap: 1.5, justifyContent: "center", flexWrap: "wrap" }}>
        {canRetry && (
          <Button variant="contained" onClick={onRetry}>
            Try again
          </Button>
        )}
        {action ?? (
          <Button component={Link} href="/" variant={canRetry ? "text" : "contained"}>
            Go to home
          </Button>
        )}
      </Box>
    </Box>
  );
}
