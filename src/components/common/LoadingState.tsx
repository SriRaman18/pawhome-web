import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import CircularProgress from "@mui/material/CircularProgress";
import Grid from "@mui/material/Grid";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";

/** A centred spinner for a whole page or section that is loading. */
export function LoadingState({ label = "Loading…", minHeight = 240 }: { label?: string; minHeight?: number }) {
  return (
    <Box
      role="status"
      aria-live="polite"
      sx={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, minHeight }}
    >
      <CircularProgress aria-hidden />
      <Typography color="text.secondary">{label}</Typography>
    </Box>
  );
}

/** Placeholder cards with the same shape as cat cards, shown while a grid loads. */
export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <Grid container spacing={3} aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, index) => (
        <Grid key={index} size={{ xs: 12, sm: 6, md: 4 }}>
          <Card>
            <Skeleton variant="rectangular" height={200} />
            <CardContent>
              <Skeleton width="60%" height={28} />
              <Skeleton width="80%" />
              <Skeleton width="40%" />
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
}

/** Placeholder rows for lists (applications, dashboard items). */
export function ListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <Box aria-busy="true" aria-label="Loading" sx={{ display: "grid", gap: 2 }}>
      {Array.from({ length: count }, (_, index) => (
        <Card key={index}>
          <CardContent sx={{ display: "flex", gap: 2, alignItems: "center" }}>
            <Skeleton variant="rounded" width={72} height={72} />
            <Box sx={{ flex: 1 }}>
              <Skeleton width="40%" height={28} />
              <Skeleton width="70%" />
            </Box>
          </CardContent>
        </Card>
      ))}
    </Box>
  );
}
