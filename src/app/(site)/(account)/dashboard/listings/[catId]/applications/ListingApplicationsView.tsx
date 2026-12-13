"use client";

import ArrowBackIcon from "@mui/icons-material/ArrowBackRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import MuiLink from "@mui/material/Link";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { ApplicationCard } from "@/components/applications/ApplicationCard";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { AccountPage } from "@/components/layout/AccountPage";
import { applicationsApi } from "@/lib/api/applications";
import { catsApi } from "@/lib/api/cats";
import { isActive } from "@/lib/applications";
import { catName } from "@/lib/format";
import { useApiResource } from "@/lib/hooks/useApiResource";
import { listingLinks } from "@/lib/listings";
import { color } from "@/theme/tokens";

/**
 * Applications for one of your cats ("View applications" / "Manage handover" on My
 * listings). Same cards as the applications page, open ones first.
 */
export function ListingApplicationsView({ catId }: { catId: string }) {
  const data = useApiResource(`listing-applications:${catId}`, async (signal) => {
    const [cat, applications] = await Promise.all([
      catsApi.get(catId, signal),
      applicationsApi.listForCat(catId, signal),
    ]);
    const sorted = [...applications].sort((a, b) => Number(isActive(b)) - Number(isActive(a)));
    return { cat, applications: sorted };
  });
  const name = data.data ? catName(data.data.cat.name) : null;

  return (
    <AccountPage>
      <MuiLink
        component={Link}
        href={listingLinks.inList(catId)}
        underline="none"
        sx={{ display: "inline-flex", alignItems: "center", gap: 0.75, alignSelf: "flex-start", fontSize: 15, fontWeight: 600, color: color.textMuted, "&:hover": { color: color.terracottaHover } }}
      >
        <ArrowBackIcon aria-hidden sx={{ fontSize: 18 }} />
        Back to my listings
      </MuiLink>

      <Box component="header" sx={{ mt: -2 }}>
        <Typography variant="h2" component="h1">
          {name ? `Applications for ${name}` : "Applications"}
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          Review each application, call applicants on the number they shared, and accept the home that fits best.
        </Typography>
      </Box>

      {data.error && !data.data ? (
        <Card>
          <ErrorState
            error={data.error}
            title={data.error.kind === "not_found" || data.error.kind === "validation" ? "Listing not found" : undefined}
            description={
              data.error.kind === "not_found" || data.error.kind === "validation"
                ? "This listing doesn't exist, was removed, or isn't yours."
                : undefined
            }
            onRetry={data.reload}
            action={
              <Button component={Link} href={listingLinks.list} variant="outlined">
                Back to my listings
              </Button>
            }
          />
        </Card>
      ) : !data.data ? (
        <Box aria-busy="true" aria-label="Loading applications" sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
          {[0, 1].map((index) => (
            <Skeleton key={index} variant="rounded" height={200} sx={{ borderRadius: "20px" }} />
          ))}
        </Box>
      ) : data.data.applications.length === 0 ? (
        <EmptyState
          title={`No applications for ${name} yet`}
          description="When someone applies, their answers and phone number appear here."
        />
      ) : (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
          {data.data.applications.map((application) => (
            <ApplicationCard key={application.id} application={application} onChanged={data.reload} />
          ))}
        </Box>
      )}
    </AccountPage>
  );
}
