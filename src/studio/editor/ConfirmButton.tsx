// A button that asks once, in place, before it does something that undo cannot take back or
// that breaks links: a dialog of the browser's own would not work in every frame the Studio runs in.
import { useState } from "react";

interface Props {
  label: string;
  /** The question; absent, the button acts at once. */
  ask?: string;
  confirmLabel?: string;
  onConfirm: () => void;
  disabled?: boolean;
  className?: string;
}

export function ConfirmButton({
  label,
  ask,
  confirmLabel = "Yes",
  onConfirm,
  disabled,
  className = "st-link",
}: Props) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button
        type="button"
        className={className}
        disabled={disabled}
        onClick={() => (ask ? setAsking(true) : onConfirm())}
      >
        {label}
      </button>
    );
  }
  return (
    <span className="st-ask">
      <span>{ask}</span>{" "}
      <button
        type="button"
        className="st-link"
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
      >
        {confirmLabel}
      </button>{" "}
      <button type="button" className="st-link" onClick={() => setAsking(false)}>
        No
      </button>
    </span>
  );
}
