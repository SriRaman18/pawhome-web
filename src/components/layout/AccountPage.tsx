import Container from "@mui/material/Container";
import type { ReactNode } from "react";

/**
 * Page frame for account pages, as in the designs: 32px above and below, 32px between
 * blocks. Full width (1280px) for the dashboard; `narrow` (896px) for forms like Profile.
 */
export function AccountPage({ children, narrow = false }: { children: ReactNode; narrow?: boolean }) {
  return (
    <Container
      maxWidth={false}
      sx={{ maxWidth: narrow ? 896 : 1280, py: 4, display: "flex", flexDirection: "column", gap: 4 }}
    >
      {children}
    </Container>
  );
}
