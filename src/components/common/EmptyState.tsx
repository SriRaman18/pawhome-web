import PetsIcon from "@mui/icons-material/Pets";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";
import { color, radius } from "@/theme/tokens";

/**
 * Shown when a list has nothing in it. Always explain what is happening and,
 * where it makes sense, offer the next step through `action` (e.g. a button).
 * Design: white card, subtle border, sage paw circle, headline-sm title.
 */
export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <Box
      sx={{
        textAlign: "center",
        p: { xs: 4, md: 6 },
        border: "1px solid",
        borderColor: "divider",
        borderRadius: `${radius.lg}px`,
        bgcolor: "background.paper",
      }}
    >
      <Box
        aria-hidden
        sx={{
          width: 48,
          height: 48,
          mx: "auto",
          mb: 2,
          borderRadius: "50%",
          bgcolor: color.sageSoft,
          color: color.sageDeep,
          display: "grid",
          placeItems: "center",
          "& svg": { fontSize: 28 },
        }}
      >
        {icon ?? <PetsIcon />}
      </Box>
      <Typography variant="h4" component="h2" sx={{ mb: 0.5 }}>
        {title}
      </Typography>
      {description && (
        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 448, mx: "auto" }}>
          {description}
        </Typography>
      )}
      {action && <Box sx={{ mt: 2, display: "flex", gap: 1.5, justifyContent: "center", flexWrap: "wrap" }}>{action}</Box>}
    </Box>
  );
}
