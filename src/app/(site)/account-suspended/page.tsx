import BlockIcon from "@mui/icons-material/Block";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import type { Metadata } from "next";
import { StatusPage } from "@/components/common/StatusPage";

export const metadata: Metadata = { title: "Account suspended" };

/**
 * Where users land when the backend reports a suspended account (at login, on start-up,
 * or on any request). The session cookie has already been cleared by the backend.
 */
export default function AccountSuspendedPage() {
  return (
    <StatusPage
      icon={<BlockIcon />}
      title="This account has been suspended"
      actions={
        <Button href="/" variant="contained">
          Go to home
        </Button>
      }
    >
      <Typography>
        You can&apos;t log in, list cats or manage adoptions with this account right now, and its listings are hidden
        from PawHome.
      </Typography>
      <Typography>Adoption records linked to this account have been kept unchanged.</Typography>
    </StatusPage>
  );
}
