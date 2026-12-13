"use client";

import ScheduleIcon from "@mui/icons-material/Schedule";
import SearchIcon from "@mui/icons-material/Search";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Card from "@mui/material/Card";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import InputAdornment from "@mui/material/InputAdornment";
import MenuItem from "@mui/material/MenuItem";
import Pagination from "@mui/material/Pagination";
import TextField from "@mui/material/TextField";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo } from "react";
import { CatCard, CatGrid, CatGridSkeleton } from "@/components/cats/CatCard";
import { DebouncedTextField } from "@/components/common/DebouncedTextField";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { visuallyHidden } from "@/lib/a11y";
import { catsApi } from "@/lib/api/cats";
import { AGE_CATEGORIES, GENDERS, INDIAN_STATES, type CatSort } from "@/lib/api/types";
import {
  DEFAULT_FILTERS,
  filtersToQuery,
  filtersToSearch,
  hasActiveFilters,
  parseFilters,
  rememberExploreHref,
  type ExploreFilters,
} from "@/lib/cats/exploreFilters";
import { AGE_CATEGORY_LABEL, GENDER_LABEL } from "@/lib/format";
import { useApiResource } from "@/lib/hooks/useApiResource";
import { color, radius } from "@/theme/tokens";

const SORT_LABEL: Record<CatSort, string> = {
  newest: "Newest first",
  oldest: "Oldest first",
  urgent: "Urgent first",
};

// ---------- Field styles from the design ----------

/** Row 1: 48px inputs, 12px corners, subtle border. */
const fieldSx = {
  "& .MuiOutlinedInput-root": { minHeight: 48, height: 48, fontSize: 16 },
  "& .MuiOutlinedInput-notchedOutline": { borderColor: color.borderSubtle },
} as const;

/** Row 2: 40px pills with label-md text ("Gender: Any"). */
const pillSx = {
  width: "auto",
  "& .MuiOutlinedInput-root": {
    minHeight: 40,
    height: 40,
    borderRadius: `${radius.full}px`,
    fontSize: 13,
    lineHeight: "18px",
    fontWeight: 600,
    letterSpacing: "0.1px",
  },
  "& .MuiOutlinedInput-input": { py: 0, pl: 1.75 },
  "& .MuiOutlinedInput-notchedOutline": { borderColor: color.borderSubtle },
} as const;

/** City and breed are typed, but look like the dropdowns beside them (dark "All cities" / "Breed: Any"). */
const selectLikePlaceholder = { "& input::placeholder": { color: color.charcoal, opacity: 1 } } as const;

/**
 * Explore cats: filters (kept in the URL) + results grid + pagination.
 * Data: GET /cats with the filters from the URL.
 */
export function ExploreCats() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();

  const filters = useMemo(() => parseFilters(new URLSearchParams(search)), [search]);
  const query = useMemo(() => filtersToQuery(filters), [filters]);

  // Remember this search for the details page's "Return to exploration" link.
  useEffect(() => {
    rememberExploreHref(`${pathname}${filtersToSearch(filters)}`);
  }, [pathname, filters]);

  const results = useApiResource(`cats:${JSON.stringify(query)}`, (signal) => catsApi.search(query, signal));

  /** Change filters: replaces the URL (no extra history entry) and goes back to page 1. */
  const update = useCallback(
    (changes: Partial<ExploreFilters>) => {
      const next = { ...filters, ...changes, page: 1 };
      router.replace(`${pathname}${filtersToSearch(next)}`, { scroll: false });
    },
    [filters, pathname, router],
  );

  const goToPage = (page: number) => {
    // A new history entry, so Back returns to the previous page of results.
    router.push(`${pathname}${filtersToSearch({ ...filters, page })}`, { scroll: false });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const commitQ = useCallback((q: string) => update({ q }), [update]);
  const commitCity = useCallback((city: string) => update({ city }), [update]);
  const commitBreed = useCallback((breed: string) => update({ breed }), [update]);
  const clearAll = () => update({ ...DEFAULT_FILTERS, sort: filters.sort });

  const data = results.data;
  const total = data?.pagination.total ?? 0;

  return (
    <>
      <Card
        component="section"
        aria-label="Search and filters"
        sx={{ p: 3, display: "flex", flexDirection: "column", gap: 2 }}
      >
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", md: "5fr 2fr 2fr 3fr" } }}>
          <DebouncedTextField
            value={filters.q}
            onCommit={commitQ}
            type="search"
            placeholder="Search by name, breed, city, or description..."
            sx={fieldSx}
            slotProps={{
              htmlInput: { maxLength: 100, "aria-label": "Search cats" },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon aria-hidden sx={{ color: color.textMuted }} />
                  </InputAdornment>
                ),
              },
            }}
          />
          <TextField
            select
            value={filters.state}
            onChange={(event) => update({ state: event.target.value as ExploreFilters["state"] })}
            sx={fieldSx}
            slotProps={{
              select: { displayEmpty: true, renderValue: (value) => (value as string) || "All states" },
              htmlInput: { "aria-label": "Filter by state" },
            }}
          >
            <MenuItem value="">All states</MenuItem>
            {INDIAN_STATES.map((state) => (
              <MenuItem key={state} value={state}>
                {state}
              </MenuItem>
            ))}
          </TextField>
          <DebouncedTextField
            value={filters.city}
            onCommit={commitCity}
            placeholder="All cities"
            sx={{ ...fieldSx, ...selectLikePlaceholder }}
            slotProps={{ htmlInput: { maxLength: 60, "aria-label": "Filter by city (type a city name)" } }}
          />
          <TextField
            select
            value={filters.sort}
            onChange={(event) => update({ sort: event.target.value as CatSort })}
            sx={fieldSx}
            slotProps={{
              select: { renderValue: (value) => `Sort: ${SORT_LABEL[value as CatSort]}` },
              htmlInput: { "aria-label": "Sort listings" },
            }}
          >
            {(Object.keys(SORT_LABEL) as CatSort[]).map((sort) => (
              <MenuItem key={sort} value={sort}>
                {SORT_LABEL[sort]}
              </MenuItem>
            ))}
          </TextField>
        </Box>

        <Box
          sx={{
            pt: 1,
            borderTop: `1px solid ${color.borderSubtle}`,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
          }}
        >
          <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
            <DebouncedTextField
              value={filters.breed}
              onCommit={commitBreed}
              placeholder="Breed: Any"
              sx={{ ...pillSx, ...selectLikePlaceholder, width: 180, "& .MuiOutlinedInput-input": { py: 0, px: 1.75 } }}
              slotProps={{ htmlInput: { maxLength: 60, "aria-label": "Filter by breed (type a breed)" } }}
            />
            <TextField
              select
              value={filters.gender}
              onChange={(event) => update({ gender: event.target.value as ExploreFilters["gender"] })}
              sx={pillSx}
              slotProps={{
                select: {
                  displayEmpty: true,
                  renderValue: (value) =>
                    `Gender: ${value ? GENDER_LABEL[value as keyof typeof GENDER_LABEL] : "Any"}`,
                },
                htmlInput: { "aria-label": "Filter by gender" },
              }}
            >
              <MenuItem value="">Any</MenuItem>
              {GENDERS.filter((gender) => gender !== "unknown").map((gender) => (
                <MenuItem key={gender} value={gender}>
                  {GENDER_LABEL[gender]}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              value={filters.ageCategory}
              onChange={(event) => update({ ageCategory: event.target.value as ExploreFilters["ageCategory"] })}
              sx={pillSx}
              slotProps={{
                select: {
                  displayEmpty: true,
                  renderValue: (value) =>
                    `Age: ${value ? AGE_CATEGORY_LABEL[value as keyof typeof AGE_CATEGORY_LABEL] : "Any"}`,
                },
                htmlInput: { "aria-label": "Filter by age category" },
              }}
            >
              <MenuItem value="">Any</MenuItem>
              {AGE_CATEGORIES.filter((age) => age !== "unknown").map((age) => (
                <MenuItem key={age} value={age}>
                  {AGE_CATEGORY_LABEL[age]}
                </MenuItem>
              ))}
            </TextField>
            <ButtonBase
              aria-pressed={filters.urgent}
              onClick={() => update({ urgent: !filters.urgent })}
              sx={{
                display: "inline-flex",
                alignItems: "center",
                gap: 0.75,
                height: 36,
                px: 1.75,
                borderRadius: `${radius.full}px`,
                border: `1px solid ${color.borderSubtle}`,
                fontSize: 13,
                lineHeight: "18px",
                fontWeight: 600,
                letterSpacing: "0.1px",
                bgcolor: filters.urgent ? color.urgentContainer : "#FFFFFF",
                color: filters.urgent ? color.urgent : color.charcoal,
                "&:hover": { bgcolor: filters.urgent ? color.urgentContainer : color.cream },
              }}
            >
              <ScheduleIcon aria-hidden sx={{ fontSize: 16 }} />
              Urgent only
            </ButtonBase>
          </Box>

          <FormControlLabel
            // Urgent rehoming only applies to available cats, so the API ignores
            // "include reserved" together with "urgent only".
            disabled={filters.urgent}
            control={
              <Checkbox
                size="small"
                checked={filters.includeReserved && !filters.urgent}
                onChange={(event) => update({ includeReserved: event.target.checked })}
              />
            }
            label="Include reserved cats"
            sx={{
              mr: 0,
              "& .MuiFormControlLabel-label": { fontSize: 13, lineHeight: "18px", fontWeight: 600, letterSpacing: "0.1px" },
            }}
          />
        </Box>
      </Card>

      {/* Announced to screen readers when results change; not shown on screen. */}
      <Box component="p" role="status" aria-live="polite" sx={visuallyHidden}>
        {results.isLoading ? "Finding cats" : data ? `${total} ${total === 1 ? "cat" : "cats"} found` : ""}
      </Box>

      {results.error && !data ? (
        <ErrorState error={results.error} onRetry={results.reload} />
      ) : results.isLoading || !data ? (
        <CatGridSkeleton count={3} />
      ) : data.items.length === 0 ? (
        <NoResults
          filtered={hasActiveFilters(filters)}
          pageOutOfRange={total > 0}
          onClear={clearAll}
          onFirstPage={() => goToPage(1)}
        />
      ) : (
        <Box component="section" aria-label="Results" sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
          <Box sx={{ opacity: results.isRefreshing ? 0.6 : 1, transition: "opacity 120ms ease-out" }}>
            <CatGrid label="Cats">
              {data.items.map((cat, index) => (
                <li key={cat.id}>
                  <CatCard cat={cat} preload={index < 3} />
                </li>
              ))}
            </CatGrid>
          </Box>
          {data.pagination.totalPages > 1 && (
            <Box component="nav" aria-label="Pagination" sx={{ display: "flex", justifyContent: "center", pt: 2 }}>
              <Pagination
                page={filters.page}
                count={data.pagination.totalPages}
                onChange={(_, page) => goToPage(page)}
                sx={{
                  "& ul": { gap: 0.5 },
                  "& .MuiPaginationItem-root": {
                    m: 0,
                    minWidth: 36,
                    height: 36,
                    borderRadius: "50%",
                    fontSize: 13,
                    fontWeight: 600,
                    fontVariantNumeric: "tabular-nums",
                    color: color.charcoal,
                  },
                  "& .MuiPaginationItem-page, & .MuiPaginationItem-previousNext": {
                    border: `1px solid ${color.borderSubtle}`,
                    bgcolor: "#FFFFFF",
                    "&:hover": { bgcolor: color.cream },
                  },
                  "& .MuiPaginationItem-previousNext.Mui-disabled": { bgcolor: color.surfaceContainer, opacity: 1, color: color.textMuted },
                  "& .MuiPaginationItem-root.Mui-selected": {
                    bgcolor: color.charcoal,
                    borderColor: color.charcoal,
                    color: color.ivory,
                    "&:hover": { bgcolor: color.charcoal },
                  },
                }}
              />
            </Box>
          )}
        </Box>
      )}
    </>
  );
}

const secondaryButtonSx = { minHeight: 44, px: 3 } as const;

function NoResults({
  filtered,
  pageOutOfRange,
  onClear,
  onFirstPage,
}: {
  filtered: boolean;
  pageOutOfRange: boolean;
  onClear: () => void;
  onFirstPage: () => void;
}) {
  if (pageOutOfRange) {
    // e.g. an old link to page 5 after some cats were adopted.
    return (
      <EmptyState
        title="This page is empty"
        description="There are fewer results now than when this link was made."
        action={
          <Button variant="outlined" color="inherit" sx={secondaryButtonSx} onClick={onFirstPage}>
            Go to the first page
          </Button>
        }
      />
    );
  }
  if (filtered) {
    return (
      <EmptyState
        title="No cats match these filters"
        description="Try a nearby city, remove the breed filter, or include reserved cats."
        action={
          <Button variant="outlined" color="inherit" sx={secondaryButtonSx} onClick={onClear}>
            Clear all filters
          </Button>
        }
      />
    );
  }
  return (
    <EmptyState
      title="No cats are listed right now"
      description="When someone lists a cat who needs a new home, it will appear here."
      action={
        <Button href="/dashboard/listings/new" variant="outlined" color="inherit" sx={secondaryButtonSx}>
          List a cat
        </Button>
      }
    />
  );
}
