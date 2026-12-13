import CheckIcon from "@mui/icons-material/CheckRounded";
import CloseIcon from "@mui/icons-material/CloseRounded";
import Box from "@mui/material/Box";
import { Fragment } from "react";
import { visuallyHidden } from "@/lib/a11y";
import type { TrackerStep } from "@/lib/applications";
import { color } from "@/theme/tokens";

/**
 * The design's adoption progress tracker: numbered circles joined by lines.
 * Done = sage tick, active = terracotta ring, upcoming = number, ended = grey cross.
 * Read by screen readers as an ordered list ("Handover, current step, Owner to confirm").
 * Phones: a vertical list (dot, then label and note beside it), so every step is visible
 * without scrolling sideways. From 600px: the design's horizontal row.
 */
export function AdoptionTracker({
  steps,
  inset = false,
}: {
  steps: TrackerStep[];
  inset?: boolean;
}) {
  const short = steps.length < 5;
  return (
    <Box
      sx={{
        p: 2,
        borderRadius: "12px",
        overflowX: { xs: "visible", sm: "auto" },
        bgcolor: inset ? color.white : color.cream,
        border: inset ? `1px solid ${color.borderSubtle}` : "none",
      }}
    >
      <Box
        component="ol"
        aria-label="Adoption progress"
        sx={{
          listStyle: "none",
          m: 0,
          p: 0,
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          alignItems: { xs: "stretch", sm: "flex-start" },
          minWidth: { xs: 0, sm: short ? undefined : 560 },
          maxWidth: {
            xs: "none",
            sm: short ? 120 * steps.length + 80 : "none",
          },
        }}
      >
        {steps.map((step, index) => (
          <Fragment key={step.label}>
            {index > 0 && (
              <Box
                component="li"
                aria-hidden
                sx={{
                  // Phones: a short vertical line under the dot; wider: the horizontal line.
                  flex: { xs: "none", sm: 1 },
                  minWidth: { xs: 0, sm: 24 },
                  width: { xs: 2, sm: "auto" },
                  height: { xs: 16, sm: 2 },
                  mt: { xs: 0.5, sm: "15px" },
                  mb: { xs: 0.5, sm: 0 },
                  ml: { xs: "15px", sm: 0 },
                  // Sage up to the last completed step, as in the design.
                  bgcolor:
                    step.state === "done" ? color.sage : color.borderSubtle,
                }}
              />
            )}
            <Box
              component="li"
              aria-current={step.state === "active" ? "step" : undefined}
              sx={{
                width: { xs: "auto", sm: 104 },
                flexShrink: 0,
                display: "flex",
                flexDirection: { xs: "row", sm: "column" },
                alignItems: "center",
                gap: { xs: 1.5, sm: 0 },
                textAlign: { xs: "left", sm: "center" },
              }}
            >
              <Box sx={{ flexShrink: 0 }}>
                <StepDot step={step} number={index + 1} />
              </Box>
              <Box
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: { xs: "flex-start", sm: "center" },
                }}
              >
                <Box
                  component="span"
                  sx={{
                    mt: { xs: 0, sm: 0.75 },
                    fontSize: 12,
                    lineHeight: "16px",
                    fontWeight: 500,
                    letterSpacing: "0.2px",
                    color:
                      step.state === "upcoming" || step.state === "ended"
                        ? color.textMuted
                        : color.charcoal,
                  }}
                >
                  {step.label}
                  {step.state === "active" && (
                    <VisuallyHidden>, current step</VisuallyHidden>
                  )}
                </Box>
                {step.note && (
                  <Box
                    component="span"
                    sx={
                      step.state === "active"
                        ? {
                            fontSize: 12,
                            lineHeight: "16px",
                            fontWeight: 500,
                            color: color.terracottaHover,
                          }
                        : {
                            fontSize: 14,
                            lineHeight: "21px",
                            color: color.textMuted,
                          }
                    }
                  >
                    {step.note}
                  </Box>
                )}
              </Box>
            </Box>
          </Fragment>
        ))}
      </Box>
    </Box>
  );
}

function VisuallyHidden({ children }: { children: string }) {
  return (
    <Box component="span" sx={visuallyHidden}>
      {children}
    </Box>
  );
}

function StepDot({ step, number }: { step: TrackerStep; number: number }) {
  const base = {
    width: 32,
    height: 32,
    borderRadius: "50%",
    display: "grid",
    placeItems: "center",
    "& svg": { fontSize: 18 },
  };
  switch (step.state) {
    case "done":
      return (
        <Box sx={{ ...base, bgcolor: color.sage, color: color.white }}>
          <CheckIcon aria-hidden />
        </Box>
      );
    case "active":
      return (
        <Box
          sx={{
            ...base,
            bgcolor: color.terracottaSoft,
            border: `2px solid ${color.terracotta}`,
          }}
        >
          <Box
            sx={{
              width: 10,
              height: 10,
              borderRadius: "50%",
              bgcolor: color.terracotta,
            }}
          />
        </Box>
      );
    case "ended":
      return (
        <Box
          sx={{
            ...base,
            bgcolor: color.surfaceContainer,
            color: color.textMuted,
          }}
        >
          <CloseIcon aria-hidden />
        </Box>
      );
    default:
      return (
        <Box
          sx={{
            ...base,
            bgcolor: color.white,
            border: `1px solid ${color.borderStrong}`,
            color: color.textMuted,
            fontSize: 12,
            fontWeight: 500,
          }}
        >
          {number}
        </Box>
      );
  }
}
