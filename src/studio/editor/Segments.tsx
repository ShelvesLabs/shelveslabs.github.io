// A few choices side by side, one chosen: radio buttons drawn as one strip.

interface Props<T extends string> {
  legend: string;
  options: readonly { id: T; label: string }[];
  value: T | undefined;
  onChange: (value: T) => void;
}

export function Segments<T extends string>({ legend, options, value, onChange }: Props<T>) {
  return (
    <fieldset className="st-sources">
      <legend className="st-visually-hidden">{legend}</legend>
      {options.map((option) => (
        <label key={option.id}>
          <input
            type="radio"
            name={legend}
            value={option.id}
            checked={value === option.id}
            onChange={() => onChange(option.id)}
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}
