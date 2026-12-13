"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Card from "@mui/material/Card";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { DEFAULT_AFTER_LOGIN } from "@/lib/navigation";
import { color, radius } from "@/theme/tokens";

/**
 * The shared frame of /login and /register (from the Stitch sign-in screen):
 * a photo with a short explanation on the left, and a card with the
 * "Sign in | Create account" switch and the form on the right.
 *
 * The switch is two links, not tabs in one page, so each form has its own URL
 * (/login, /register) and the "next" return path is kept when switching.
 */
export function AuthShell({
  mode,
  next,
  children,
}: {
  mode: "login" | "register";
  /** Where to go after signing in (already validated), or null for the dashboard. */
  next: string | null;
  children: ReactNode;
}) {
  const { status } = useAuth();
  const router = useRouter();

  // Already signed in (e.g. opened /login in a second tab): go where they were heading.
  useEffect(() => {
    if (status === "authenticated") router.replace(next ?? DEFAULT_AFTER_LOGIN);
  }, [status, next, router]);

  const query = next ? `?next=${encodeURIComponent(next)}` : "";

  return (
    <Container
      sx={{
        // max-w-5xl from the design
        maxWidth: { lg: 1024 },
        py: 4,
        display: "grid",
        gap: 4,
        gridTemplateColumns: { xs: "1fr", lg: "5fr 7fr" },
        alignItems: "center",
      }}
    >
      <Box sx={{ display: { xs: "none", lg: "flex" }, flexDirection: "column", gap: 3 }}>
        <Box
          sx={{
            position: "relative",
            aspectRatio: "4 / 3",
            borderRadius: `${radius.lg}px`,
            overflow: "hidden",
            border: `1px solid ${color.borderSubtle}`,
            bgcolor: color.cream,
          }}
        >
          <Image
            src="/images/cat-miso.jpg"
            alt="Calico cat resting on a sunlit windowsill"
            fill
            sizes="400px"
            preload
            style={{ objectFit: "cover" }}
          />
        </Box>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
          <Typography variant="h3" component="p">
            One account to adopt or rehome
          </Typography>
          <Typography color="text.secondary" sx={{ textWrap: "pretty" }}>
            Every registered member on PawHome can both list cats needing a loving home and apply to adopt. Sign in
            with your phone number and password.
          </Typography>
        </Box>
      </Box>

      <Card sx={{ p: { xs: 3, sm: 4 }, display: "flex", flexDirection: "column", gap: 3 }}>
        <Box
          component="nav"
          aria-label="Sign in or create an account"
          sx={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 0.5,
            p: 0.5,
            borderRadius: `${radius.md}px`,
            bgcolor: color.surfaceContainer,
            border: `1px solid ${color.borderSubtle}`,
          }}
        >
          <SwitchLink href={`/login${query}`} active={mode === "login"}>
            Sign in
          </SwitchLink>
          <SwitchLink href={`/register${query}`} active={mode === "register"}>
            Create account
          </SwitchLink>
        </Box>
        {children}
      </Card>
    </Container>
  );
}

function SwitchLink({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <ButtonBase
      component={Link}
      href={href}
      replace
      aria-current={active ? "page" : undefined}
      sx={{
        py: 1.25,
        borderRadius: `${radius.full}px`,
        fontSize: 15,
        lineHeight: "20px",
        fontWeight: 600,
        bgcolor: active ? "#FFFFFF" : "transparent",
        color: active ? color.charcoal : color.textMuted,
        "&:hover": { color: color.charcoal },
      }}
    >
      {children}
    </ButtonBase>
  );
}

/** Heading + one-line explanation at the top of each form. */
export function AuthFormHeading({ title, description }: { title: string; description: string }) {
  return (
    <Box>
      <Typography variant="h4" component="h1">
        {title}
      </Typography>
      <Typography color="text.secondary">{description}</Typography>
    </Box>
  );
}
