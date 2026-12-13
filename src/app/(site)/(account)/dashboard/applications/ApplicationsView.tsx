"use client";

import InboxIcon from "@mui/icons-material/InboxOutlined";
import SendIcon from "@mui/icons-material/SendOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Card from "@mui/material/Card";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { ApplicationCard } from "@/components/applications/ApplicationCard";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { AccountPage } from "@/components/layout/AccountPage";
import { applicationsApi } from "@/lib/api/applications";
import { collectAll, myCatsApi } from "@/lib/api/favourites";
import type { ApplicationSummary } from "@/lib/api/types";
import { myApplicationsApi } from "@/lib/api/users";
import { isActive } from "@/lib/applications";
import { useApiResource } from "@/lib/hooks/useApiResource";
import { color } from "@/theme/tokens";

type View = "owner" | "applicant";

/** Things waiting on you first, then other open ones, then finished ones; newest first within each. */
function sortForViewer(applications: ApplicationSummary[]): ApplicationSummary[] {
  const rank = (application: ApplicationSummary) =>
    !isActive(application) ? 2 : application.nextActor === application.viewerRole ? 0 : 1;
  return [...applications].sort(
    (a, b) => rank(a) - rank(b) || new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
}

/**
 * Owner side: the API lists applications per cat (GET /cats/:id/applications), so this
 * reads your listings, then each listing's applications, in parallel. People list few cats.
 * (Applications for a listing you removed are not shown here.)
 */
async function loadReceived(signal: AbortSignal): Promise<ApplicationSummary[]> {
  const cats = await collectAll((page) => myCatsApi.list(page, 50, signal), (cat) => cat.id);
  const perCat = await Promise.all(cats.map((catId) => applicationsApi.listForCat(catId, signal)));
  return sortForViewer(perCat.flat());
}

async function loadMine(signal: AbortSignal): Promise<ApplicationSummary[]> {
  const mine = await collectAll((page) => myApplicationsApi.list({ page, limit: 50 }, signal), (item) => item);
  return sortForViewer(mine);
}

/**
 * /dashboard/applications, as in the "Applications & adoption progress" design: a
 * switch between applications you received (as owner) and the ones you sent.
 * The chosen side is kept in the URL (?view=applicant) so links and Back work.
 */
export function ApplicationsView() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const view: View = searchParams.get("view") === "applicant" ? "applicant" : "owner";

  const received = useApiResource(view === "owner" ? "applications:received" : null, loadReceived);
  const mine = useApiResource(view === "applicant" ? "applications:mine" : null, loadMine);
  const resource = view === "owner" ? received : mine;

  const switchTo = (next: View) => router.replace(next === "owner" ? pathname : `${pathname}?view=applicant`, { scroll: false });

  return (
    <AccountPage>
      <Box
        component="header"
        sx={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 2 }}
      >
        <Box>
          <Typography variant="h2" component="h1">
            Applications &amp; adoption progress
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            Review applications for your cats or track your own adoption applications through handover.
          </Typography>
        </Box>

        <Box
          role="tablist"
          aria-label="Application role view"
          sx={{
            display: "inline-flex",
            gap: 0.5,
            p: 0.5,
            borderRadius: "999px",
            bgcolor: color.surfaceContainer,
            border: `1px solid ${color.borderSubtle}`,
          }}
        >
          <RoleTab selected={view === "owner"} onSelect={() => switchTo("owner")} icon={<InboxIcon />}>
            Applications received (Owner)
          </RoleTab>
          <RoleTab selected={view === "applicant"} onSelect={() => switchTo("applicant")} icon={<SendIcon />}>
            My applications (Applicant)
          </RoleTab>
        </Box>
      </Box>

      <Box role="tabpanel" aria-label={view === "owner" ? "Applications received" : "My applications"}>
        {resource.error && !resource.data ? (
          <Card>
            <ErrorState error={resource.error} title="We couldn't load applications" onRetry={resource.reload} />
          </Card>
        ) : !resource.data ? (
          <Box aria-busy="true" aria-label="Loading applications" sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
            {[0, 1].map((index) => (
              <Skeleton key={index} variant="rounded" height={200} sx={{ borderRadius: "20px" }} />
            ))}
          </Box>
        ) : resource.data.length === 0 ? (
          view === "owner" ? (
            <EmptyState
              title="No applications yet"
              description="When someone applies to adopt one of your cats, their application appears here."
              action={
                <Button component={Link} href="/dashboard/listings" variant="outlined">
                  Go to my listings
                </Button>
              }
            />
          ) : (
            <EmptyState
              title="You haven't applied for a cat yet"
              description="Find a cat you'd like to adopt and send the caregiver an application."
              action={
                <Button component={Link} href="/cats" variant="contained">
                  Explore cats
                </Button>
              }
            />
          )
        ) : (
          <ApplicationList applications={resource.data} view={view} onChanged={resource.reload} />
        )}
      </Box>
    </AccountPage>
  );
}

function ApplicationList({
  applications,
  view,
  onChanged,
}: {
  applications: ApplicationSummary[];
  view: View;
  onChanged: () => void;
}) {
  // Any change can affect other applications (accepting declines the rest), so reload all.
  const card = (application: ApplicationSummary) => (
    <ApplicationCard key={application.id} application={application} onChanged={onChanged} />
  );
  if (view === "owner") {
    return <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>{applications.map(card)}</Box>;
  }
  // As in the design, applications that ended early (short tracker) sit two per row
  // below the others. Completed adoptions keep the full width their 5-step tracker needs.
  const endedEarly = (application: ApplicationSummary) => !isActive(application) && application.status !== "completed";
  const open = applications.filter((application) => !endedEarly(application));
  const past = applications.filter(endedEarly);
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
      {open.map(card)}
      {past.length > 0 && (
        <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" } }}>{past.map(card)}</Box>
      )}
    </Box>
  );
}

function RoleTab({
  selected,
  onSelect,
  icon,
  children,
}: {
  selected: boolean;
  onSelect: () => void;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <ButtonBase
      role="tab"
      aria-selected={selected}
      onClick={onSelect}
      sx={{
        gap: 0.5,
        px: 2,
        py: 1,
        borderRadius: "999px",
        fontSize: 15,
        lineHeight: "20px",
        fontWeight: 600,
        bgcolor: selected ? color.white : "transparent",
        color: selected ? color.charcoal : color.textMuted,
        "& svg": { fontSize: 18 },
        "&:hover": { color: color.charcoal },
        "&:focus-visible": { outline: `2px solid ${color.terracottaHover}`, outlineOffset: 2 },
      }}
    >
      {icon}
      {children}
    </ButtonBase>
  );
}
