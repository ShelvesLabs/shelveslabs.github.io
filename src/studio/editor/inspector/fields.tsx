// The inspector's building blocks: a labelled field, a text box that commits on leaving, and the
// editors of a written value for each kind of prop.
import { type ReactNode, useEffect, useState } from "react";
import type { CatalogEntry } from "../../catalog/spec.ts";
import type { Literal } from "../../model/project.ts";

export type Spec = CatalogEntry["props"][string];

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <div className="st-field">
      <span className="st-field-label">{label}</span>
      <div className="st-field-body">{children}</div>
      {hint && <p className="st-hint">{hint}</p>}
    </div>
  );
}

interface LazyTextProps {
  value: string;
  onCommit: (value: string) => void;
  label: string;
  placeholder?: string;
}

/** A text box that changes the project when it loses focus or on Enter, not at every key. */
export function LazyText({ value, onCommit, label, placeholder }: LazyTextProps) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const commit = () => {
    if (draft !== value) onCommit(draft);
  };
  return (
    <input
      className="st-input"
      aria-label={label}
      placeholder={placeholder}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit();
      }}
    />
  );
}

const recordOf = (item: Literal) => (item ?? {}) as Record<string, Literal>;

function optionsToText(value: Literal | undefined, keys: readonly string[]): string {
  if (!Array.isArray(value)) return "";
  const line = (item: Literal) => keys.map((k) => String(recordOf(item)[k] ?? "")).join(" | ");
  return (value as readonly Literal[]).map(line).join("\n");
}

function lineToOption(line: string, keys: readonly string[]): Literal {
  const parts = line.split("|").map((p) => p.trim());
  return Object.fromEntries(keys.map((k, i) => [k, parts[i] ?? parts[0] ?? ""]));
}

function textToOptions(text: string, keys: readonly string[]): Literal {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.map((line) => lineToOption(line, keys));
}

interface EditorProps {
  spec: Spec;
  value: Literal | undefined;
  onChange: (value: Literal | undefined) => void;
}

function BoolEditor({ spec, value, onChange }: EditorProps) {
  return (
    <input
      type="checkbox"
      aria-label={spec.label}
      checked={value === true}
      onChange={(e) => onChange(e.target.checked)}
    />
  );
}

function NumberEditor({ spec, value, onChange }: EditorProps) {
  return (
    <input
      className="st-input"
      type="number"
      aria-label={spec.label}
      value={typeof value === "number" ? value : ""}
      min={spec.min}
      max={spec.max}
      step={spec.step ?? "any"}
      onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
    />
  );
}

function EnumEditor({ spec, value, onChange }: EditorProps) {
  return (
    <select
      className="st-input"
      aria-label={spec.label}
      value={typeof value === "string" ? value : ""}
      onChange={(e) => onChange(e.target.value || undefined)}
    >
      <option value="">{spec.required ? "Choose…" : "(default)"}</option>
      {(spec.values ?? []).map((v) => (
        <option key={v} value={v}>
          {v}
        </option>
      ))}
    </select>
  );
}

function OptionsEditor({ spec, value, onChange }: EditorProps) {
  const keys = spec.keys ?? ["value", "label"];
  const text = optionsToText(value, keys);
  const [draft, setDraft] = useState(text);
  useEffect(() => setDraft(text), [text]);
  return (
    <>
      <textarea
        className="st-input st-code"
        rows={4}
        aria-label={spec.label}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          if (draft !== text) onChange(textToOptions(draft, keys));
        }}
      />
      <p className="st-hint">One per line: {keys.join(" | ")}</p>
    </>
  );
}

function TextEditor({ spec, value, onChange }: EditorProps) {
  const text = value == null ? "" : String(value);
  return <LazyText label={spec.label} value={text} onCommit={onChange} />;
}

const EDITORS: Partial<Record<string, (props: EditorProps) => ReactNode>> = {
  bool: BoolEditor,
  number: NumberEditor,
  enum: EnumEditor,
  options: OptionsEditor,
};

/** The editor of a value written in the project, for the prop's kind. */
export function LiteralEditor(props: EditorProps) {
  const Editor = EDITORS[props.spec.kind] ?? TextEditor;
  return <Editor {...props} />;
}
