import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

/**
 * A full-page message for system screens (404, account suspended...).
 * Works in Server Components: pass buttons with a plain `href`, e.g. <Button href="/">.
 */
export function StatusPage({
  icon,
  eyebrow,
  title,
  children,
  actions,
}: {
  icon: ReactNode;
  eyebrow?: string;
  title: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <Container maxWidth="sm" sx={{ py: { xs: 8, md: 12 }, textAlign: "center" }}>
      <Box sx={{ color: "primary.main", mb: 2, "& svg": { fontSize: 64 } }} aria-hidden>
        {icon}
      </Box>
      {eyebrow && (
        <Typography variant="overline" color="text.secondary">
          {eyebrow}
        </Typography>
      )}
      <Typography variant="h2" component="h1" gutterBottom>
        {title}
      </Typography>
      <Box sx={{ color: "text.secondary", "& p": { mb: 1.5 } }}>{children}</Box>
      {actions && (
        <Box sx={{ mt: 4, display: "flex", gap: 1.5, justifyContent: "center", flexWrap: "wrap" }}>{actions}</Box>
      )}
    </Container>
  );
}
