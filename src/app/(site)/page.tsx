import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import Image from "next/image";
import { color, radius } from "@/theme/tokens";
import { HappyTailsPreview, HeroStats, RecentCats } from "./HomeSections";

/**
 * Home, following the Stitch home screen: hero, urgent rehoming band, recently listed
 * cats, Happy Tails. The text is static (prerendered); the cat sections load from the
 * API in the browser and hide themselves while there is nothing to show.
 */
export default function HomePage() {
  return (
    <>
      <Box component="section" sx={{ py: { xs: 6, md: 8 } }}>
        <Container maxWidth="lg">
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" },
              alignItems: "center",
              gap: 4,
            }}
          >
            <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <Typography variant="overline" sx={{ color: color.terracotta }}>
                Adoption-only community
              </Typography>
              <Typography variant="h1" sx={{ textWrap: "balance" }}>
                Every cat deserves a loving home.
              </Typography>
              <Typography variant="bodyLarge" color="text.secondary" sx={{ maxWidth: "65ch", textWrap: "pretty" }}>
                A warm, calm, and trustworthy platform connecting people rehoming cats with families ready to
                adopt—with honest health notes, structured applications, and guided handovers.
              </Typography>
              <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 2 }}>
                <Button
                  href="/cats"
                  variant="contained"
                  endIcon={<ArrowForwardIcon />}
                  sx={{ minHeight: 48, px: 3 }}
                >
                  Explore cats
                </Button>
                <Button href="/dashboard/listings/new" variant="outlined" color="inherit" sx={{ minHeight: 48, px: 3 }}>
                  List a cat
                </Button>
              </Box>
              <HeroStats />
            </Box>

            <Box
              sx={{
                position: "relative",
                aspectRatio: "4 / 3",
                borderRadius: `${radius.lg}px`,
                overflow: "hidden",
                border: "1px solid",
                borderColor: "divider",
                bgcolor: color.cream,
              }}
            >
              <Image
                src="/images/hero.jpg"
                alt="Calm ginger tabby cat resting on a warm cream linen sofa in morning sunlight"
                fill
                // The hero is the largest thing on the page: start loading it early.
                preload
                fetchPriority="high"
                sizes="(max-width: 1200px) 100vw, 616px"
                style={{ objectFit: "cover" }}
              />
            </Box>
          </Box>
        </Container>
      </Box>

      <RecentCats />
      <HappyTailsPreview />
    </>
  );
}
