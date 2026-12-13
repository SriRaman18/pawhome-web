import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import MuiLink from "@mui/material/Link";
import type { ReactNode } from "react";
import { Logo } from "@/components/layout/Logo";
import { color } from "@/theme/tokens";

/**
 * Sign in / Create account: a minimal header (logo + "Back to explore") and no footer,
 * so nothing distracts from the form. "(auth)" is a route group: no URL segment.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <Container
        component="header"
        maxWidth="lg"
        sx={{ height: 72, display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}
      >
        <Logo />
        <MuiLink
          href="/cats"
          underline="none"
          sx={{
            fontSize: 15,
            lineHeight: "20px",
            fontWeight: 600,
            color: color.textMuted,
            "&:hover": { color: color.terracottaHover },
          }}
        >
          Back to explore
        </MuiLink>
      </Container>
      <Box component="main" id="main-content" sx={{ flex: 1, display: "flex", alignItems: "center" }}>
        {children}
      </Box>
    </Box>
  );
}
