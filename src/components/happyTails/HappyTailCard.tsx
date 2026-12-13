"use client";

import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import Image from "next/image";
import type { HappyTail } from "@/lib/api/types";
import { catName, formatAdoptionMonth } from "@/lib/format";
import { color } from "@/theme/tokens";

/**
 * One published adoption story, as in the Happy Tails design: a 4:3 photo, then the
 * cat's name with "Adopted Nov 2026" in sage, the city, and the story in the quote
 * style. Only what the public API sends: no owner or adopter details exist here.
 *
 * `clampLines` cuts long stories (Home preview); the Happy Tails page shows them whole.
 */
export function HappyTailCard({
  tail,
  sizes,
  clampLines,
  headingLevel = "h2",
}: {
  tail: HappyTail;
  sizes: string;
  clampLines?: number;
  headingLevel?: "h2" | "h3";
}) {
  const name = catName(tail.catName);
  return (
    <Card component="article" sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      {tail.photos[0] && (
        <Box sx={{ position: "relative", aspectRatio: "4 / 3", bgcolor: color.cream }}>
          <Image
            src={tail.photos[0].url}
            alt={`${name} in their new home`}
            fill
            sizes={sizes}
            style={{ objectFit: "cover" }}
          />
        </Box>
      )}
      <Box sx={{ p: 3, display: "flex", flexDirection: "column", gap: 1, flex: 1 }}>
        <Box
          component="header"
          sx={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 1, flexWrap: "wrap" }}
        >
          <Typography variant="h5" component={headingLevel}>
            {name}
          </Typography>
          {tail.adoptionMonth && (
            <Typography variant="labelMedium" sx={{ color: color.sageDeep }}>
              Adopted {formatAdoptionMonth(tail.adoptionMonth)}
            </Typography>
          )}
        </Box>
        <Typography variant="labelMedium" color="text.secondary">
          {tail.city}
        </Typography>
        <Typography
          variant="quote"
          sx={{
            textWrap: "pretty",
            ...(clampLines && {
              display: "-webkit-box",
              WebkitLineClamp: clampLines,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }),
          }}
        >
          {tail.story}
        </Typography>
      </Box>
    </Card>
  );
}
