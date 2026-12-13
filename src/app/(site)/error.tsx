"use client";

import ErrorOutlineIcon from "@mui/icons-material/ErrorOutlineRounded";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { useEffect } from "react";
import { StatusPage } from "@/components/common/StatusPage";

/**
 * Catches unexpected errors thrown while rendering a page (a bug, not an API error:
 * screens handle API errors themselves with <ErrorState>). Header and footer stay visible.
 */
export default function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // Visible in the browser console during development.
    console.error(error);
  }, [error]);

  return (
    <StatusPage
      icon={<ErrorOutlineIcon />}
      title="Something went wrong"
      actions={
        <>
          <Button variant="contained" onClick={() => retry()}>
            Try again
          </Button>
          <Button href="/">Go to home</Button>
        </>
      }
    >
      <Typography>This page ran into a problem. Trying again usually helps.</Typography>
    </StatusPage>
  );
}
