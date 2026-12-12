"use client";
import { useId } from "react";

/** Native checkbox semantics; the visual track is a sibling, not a pseudo-element on an input. */
export function ToggleSetting({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <label className="toggle-label">
      <span className="toggle-copy">
        <span id={`${id}-title`}>{title}</span>
        <small id={`${id}-description`}>{description}</small>
      </span>
      <span className="toggle-control">
        <input
          className="sr-only"
          type="checkbox"
          role="switch"
          aria-labelledby={`${id}-title`}
          aria-describedby={`${id}-description`}
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span className="toggle-track" aria-hidden="true">
          <span className="toggle-thumb" />
        </span>
      </span>
    </label>
  );
}
