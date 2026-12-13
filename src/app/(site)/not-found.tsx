import SearchOffIcon from "@mui/icons-material/SearchOff";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import type { Metadata } from "next";
import { StatusPage } from "@/components/common/StatusPage";

export const metadata: Metadata = { title: "Page not found" };

/** Shown for any URL that doesn't match a page, and when a page calls notFound(). */
export default function NotFound() {
  return (
    <StatusPage
      icon={<SearchOffIcon />}
      eyebrow="404"
      title="We couldn't find that page"
      actions={
        <>
          <Button href="/cats" variant="contained">
            Explore cats
          </Button>
          <Button href="/">Go to home</Button>
        </>
      }
    >
      <Typography>The link may be broken, or the page may have been removed.</Typography>
    </StatusPage>
  );
}
