"use client";

import MenuIcon from "@mui/icons-material/Menu";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import MuiLink from "@mui/material/Link";
import ListItemText from "@mui/material/ListItemText";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Toolbar from "@mui/material/Toolbar";
import Link from "next/link";
import { useState } from "react";
import { ACCOUNT_NAV, MAIN_NAV, isActive } from "@/config/navigation";
import { useAuth } from "@/lib/auth/AuthProvider";
import { color } from "@/theme/tokens";
import { Logo } from "./Logo";
import { MobileNav } from "./MobileNav";
import { UserAvatar } from "./UserAvatar";
import { WithPathname } from "./WithPathname";

export function Header() {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <AppBar position="sticky" component="header">
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ gap: 3 }}>
          <IconButton
            edge="start"
            aria-label="Open menu"
            onClick={() => setDrawerOpen(true)}
            sx={{ display: { xs: "inline-flex", md: "none" } }}
          >
            <MenuIcon />
          </IconButton>

          <Logo />

          <Box
            component="nav"
            aria-label="Main"
            sx={{ display: { xs: "none", md: "flex" }, alignItems: "center", gap: 3, ml: 4 }}
          >
            <WithPathname
              render={(pathname) =>
                MAIN_NAV.map((item) => {
                  const active = isActive(item, pathname);
                  return (
                    <MuiLink
                      key={item.href}
                      component={Link}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      underline="none"
                      sx={{
                        // label-lg; active = terracotta, others = muted until hover
                        fontSize: 15,
                        lineHeight: "20px",
                        fontWeight: 600,
                        color: active ? color.terracotta : color.textMuted,
                        "&:hover": { color: active ? color.terracotta : color.charcoal },
                      }}
                    >
                      {item.label}
                    </MuiLink>
                  );
                })
              }
            />
          </Box>

          <Box sx={{ flexGrow: 1 }} />

          <AuthArea />
        </Toolbar>
      </Container>

      <MobileNav open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </AppBar>
  );
}

/** A short fade, so the login buttons or account menu appear calmly once the session is known. */
const fadeIn = {
  "@keyframes headerFadeIn": { from: { opacity: 0 }, to: { opacity: 1 } },
  animation: "headerFadeIn 150ms ease-out",
} as const;

/** Right side of the header: login/register buttons, or the account menu. */
function AuthArea() {
  const { status, user, logout } = useAuth();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  // While the one-time login check runs (a fraction of a second on page load), show
  // nothing: no spinner or skeleton flashing in the header. The answer then fades in.
  if (status === "loading") {
    return <Box aria-hidden sx={{ height: 40 }} />;
  }

  if (status !== "authenticated" || !user) {
    return (
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, ...fadeIn }}>
        <MuiLink
          component={Link}
          href="/login"
          underline="none"
          sx={{ px: 1.5, py: 1, fontSize: 15, lineHeight: "20px", fontWeight: 600, color: color.charcoal, "&:hover": { color: color.terracotta } }}
        >
          Log in
        </MuiLink>
        <Button
          component={Link}
          href="/register"
          variant="contained"
          sx={{ display: { xs: "none", sm: "inline-flex" }, minHeight: 40, py: 1.25, px: 2 }}
        >
          Create account
        </Button>
      </Box>
    );
  }

  const closeMenu = () => setAnchor(null);

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 2, ...fadeIn }}>
      <Button
        component={Link}
        href="/dashboard/listings/new"
        variant="outlined"
        color="inherit"
        sx={{
          display: { xs: "none", sm: "inline-flex" },
          borderRadius: "999px",
          minHeight: 36,
          px: 2,
          fontSize: 15,
          lineHeight: "20px",
          borderColor: color.borderStrong,
          bgcolor: color.white,
        }}
      >
        List a cat
      </Button>
      <WithPathname
        render={(pathname) => {
          const onDashboard = pathname === "/dashboard" || Boolean(pathname?.startsWith("/dashboard/"));
          const onProfile = pathname === "/profile";
          return (
            <>
              <MuiLink
                component={Link}
                href="/dashboard"
                underline="none"
                aria-current={pathname === "/dashboard" ? "page" : undefined}
                sx={{
                  display: { xs: "none", sm: "inline" },
                  fontSize: 15,
                  lineHeight: "20px",
                  fontWeight: 600,
                  color: onDashboard ? color.terracotta : color.textMuted,
                  "&:hover": { color: onDashboard ? color.terracotta : color.charcoal },
                }}
              >
                Dashboard
              </MuiLink>
              <IconButton
                onClick={(event) => setAnchor(event.currentTarget)}
                aria-label="Open account menu"
                aria-controls={anchor ? "account-menu" : undefined}
                aria-haspopup="true"
                aria-expanded={anchor ? "true" : undefined}
                sx={{ p: 0 }}
              >
                <UserAvatar name={user.fullName} photoUrl={user.photo?.url} ring={onProfile} />
              </IconButton>
            </>
          );
        }}
      />
      <Menu
        id="account-menu"
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={closeMenu}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <MenuItem disabled sx={{ opacity: "1 !important" }}>
          <ListItemText primary={user.displayName} secondary={`${user.location.city}, ${user.location.state}`} />
        </MenuItem>
        <Divider />
        {ACCOUNT_NAV.map((item) => (
          <MenuItem key={item.href} component={Link} href={item.href} onClick={closeMenu}>
            {item.label}
          </MenuItem>
        ))}
        <Divider />
        <MenuItem
          onClick={() => {
            closeMenu();
            void logout();
          }}
        >
          Log out
        </MenuItem>
      </Menu>
    </Box>
  );
}
