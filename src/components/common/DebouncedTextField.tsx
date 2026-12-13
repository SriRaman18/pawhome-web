"use client";

import TextField, { type TextFieldProps } from "@mui/material/TextField";
import { useEffect, useState } from "react";

/**
 * A text field that reports its value only after the user pauses typing (default 400 ms),
 * so a search runs once per word instead of once per key press.
 *
 * `value` comes from outside (here: the URL). If it changes for another reason
 * (e.g. "Clear all filters"), the field shows the new value.
 */
export function DebouncedTextField({
  value,
  onCommit,
  delay = 400,
  ...props
}: Omit<TextFieldProps, "value" | "onChange"> & {
  value: string;
  onCommit: (value: string) => void;
  delay?: number;
}) {
  const [draft, setDraft] = useState(value);
  const [lastValue, setLastValue] = useState(value);

  // Outside value changed: adopt it (React's "adjust state during render" pattern).
  if (value !== lastValue) {
    setLastValue(value);
    setDraft(value);
  }

  useEffect(() => {
    if (draft.trim() === value.trim()) return;
    const timer = setTimeout(() => onCommit(draft.trim()), delay);
    return () => clearTimeout(timer);
  }, [draft, value, delay, onCommit]);

  return (
    <TextField
      {...props}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onKeyDown={(event) => {
        // Enter searches right away.
        if (event.key === "Enter" && draft.trim() !== value.trim()) onCommit(draft.trim());
      }}
    />
  );
}
