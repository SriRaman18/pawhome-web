"use client";

import AutoStoriesOutlinedIcon from "@mui/icons-material/AutoStoriesOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import HandshakeOutlinedIcon from "@mui/icons-material/HandshakeOutlined";
import SearchIcon from "@mui/icons-material/Search";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import type { ReactElement } from "react";
import { color } from "@/theme/tokens";

type Step = {
  /** Anchor for links such as the footer's "Before you apply" and "Handover checklist". */
  id: string;
  title: string;
  body: string;
  icon: ReactElement;
  /** Icon circle colours. */
  tint: { bg: string; fg: string };
};

const neutral = { bg: color.surfaceContainer, fg: color.terracottaHover };

const STEPS: Step[] = [
  {
    id: "before-you-apply",
    title: "1. Discover a cat & review their care profile",
    body: "Browse available cats by location, age, breed, and temperament. Review vaccination status, neutering, medical notes, and any special care requirements before applying.",
    icon: <SearchIcon />,
    tint: neutral,
  },
  {
    id: "apply",
    title: "2. Submit an adoption application",
    body: "Share your motivation, pet experience, home environment, and long-term care plan. You'll consent to share your profile phone number with the caregiver while the application is pending or accepted.",
    icon: <DescriptionOutlinedIcon />,
    tint: neutral,
  },
  {
    id: "reserved",
    title: "3. Caregiver reviews & reserves the cat",
    body: "When a caregiver accepts your application, the cat's listing automatically becomes Reserved. You can then coordinate a meet-and-greet by phone.",
    icon: <HandshakeOutlinedIcon />,
    tint: { bg: color.warningContainer, fg: color.warning },
  },
  {
    id: "handover",
    title: "4. Confirm handover & receipt",
    body: "First, the caregiver confirms the handover in PawHome. Then the adopter confirms receipt. Once both confirm, the adoption is completed and the cat's listing becomes read-only.",
    icon: <VerifiedOutlinedIcon />,
    tint: { bg: color.successContainer, fg: color.success },
  },
  {
    id: "happy-tails",
    title: "5. Share a Happy Tails story",
    body: "After completion, the original caregiver may publish a short Happy Tails story celebrating the adoption—with no personal names or phone numbers shown publicly.",
    icon: <AutoStoriesOutlinedIcon />,
    tint: { bg: color.surfaceContainer, fg: color.sageDeep },
  },
];

/** "How adoption works on PawHome": the five steps and a closing call to action. */
export function AdoptionGuideView() {
  return (
    <Container maxWidth={false} sx={{ maxWidth: 896, py: 6, display: "flex", flexDirection: "column", gap: 4 }}>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
        <Typography variant="h2" component="h1">
          How adoption works on PawHome
        </Typography>
        <Typography variant="bodyLarge" color="text.secondary" sx={{ textWrap: "pretty" }}>
          PawHome is an adoption-only platform. Every registered member can both rehome a cat and apply to adopt,
          following a clear, accountable five-step journey.
        </Typography>
      </Box>

      <Box component="ol" sx={{ listStyle: "none", m: 0, p: 0, display: "flex", flexDirection: "column", gap: 2 }}>
        {STEPS.map((step) => (
          <Card
            key={step.id}
            component="li"
            id={step.id}
            // Keeps the step clear of the sticky 72px header when opened from a link.
            sx={{ p: 3, display: "flex", alignItems: "flex-start", gap: 2, scrollMarginTop: 96 }}
          >
            <Box
              aria-hidden
              sx={{
                width: 40,
                height: 40,
                flexShrink: 0,
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                bgcolor: step.tint.bg,
                color: step.tint.fg,
                "& svg": { fontSize: 22 },
              }}
            >
              {step.icon}
            </Box>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
              <Typography variant="h5" component="h2">
                {step.title}
              </Typography>
              <Typography color="text.secondary" sx={{ textWrap: "pretty" }}>
                {step.body}
              </Typography>
            </Box>
          </Card>
        ))}
      </Box>

      <Box
        sx={{
          p: 3,
          borderRadius: "20px",
          bgcolor: color.cream,
          border: `1px solid ${color.borderSubtle}`,
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h5" component="h2">
            Ready to meet a cat?
          </Typography>
          <Typography color="text.secondary">Browse available cats or create a listing for a cat in your care.</Typography>
        </Box>
        <Button component={Link} href="/cats" variant="contained">
          Explore cats
        </Button>
      </Box>
    </Container>
  );
}
