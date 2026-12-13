"use client";

import ArrowBackIcon from "@mui/icons-material/ArrowBackRounded";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import MuiLink from "@mui/material/Link";
import Link from "next/link";
import { ApplicationCard } from "@/components/applications/ApplicationCard";
import { ErrorState } from "@/components/common/ErrorState";
import { LoadingState } from "@/components/common/LoadingState";
import { AccountPage } from "@/components/layout/AccountPage";
import { applicationsApi } from "@/lib/api/applications";
import { useApiResource } from "@/lib/hooks/useApiResource";
import { color } from "@/theme/tokens";

/**
 * One application with everything: tracker, answers, full timeline and the actions the
 * backend allows. The dashboard's cards link here. Only the owner and the applicant can
 * open it; anyone else gets "not found" from the API.
 */
export function ApplicationDetailView({ applicationId }: { applicationId: string }) {
  const application = useApiResource(`application:${applicationId}`, (signal) =>
    applicationsApi.get(applicationId, signal),
  );
  const backHref =
    application.data?.viewerRole === "applicant" ? "/dashboard/applications?view=applicant" : "/dashboard/applications";

  return (
    <AccountPage>
      <MuiLink
        component={Link}
        href={backHref}
        underline="none"
        sx={{ display: "inline-flex", alignItems: "center", gap: 0.75, alignSelf: "flex-start", fontSize: 15, fontWeight: 600, color: color.textMuted, "&:hover": { color: color.terracottaHover } }}
      >
        <ArrowBackIcon aria-hidden sx={{ fontSize: 18 }} />
        Back to applications
      </MuiLink>

      {application.error && !application.data ? (
        <Card>
          <ErrorState
            error={application.error}
            title={
              application.error.kind === "not_found" || application.error.kind === "validation"
                ? "Application not found"
                : undefined
            }
            description={
              application.error.kind === "not_found" || application.error.kind === "validation"
                ? "This application doesn't exist, or it isn't one of yours."
                : undefined
            }
            onRetry={application.reload}
            action={
              <Button component={Link} href="/dashboard" variant="outlined">
                Go to dashboard
              </Button>
            }
          />
        </Card>
      ) : !application.data ? (
        <LoadingState label="Loading application…" />
      ) : (
        <ApplicationCard
          application={application.data}
          variant="page"
          onChanged={(fresh) => (fresh ? application.setData(fresh) : application.reload())}
        />
      )}
    </AccountPage>
  );
}
