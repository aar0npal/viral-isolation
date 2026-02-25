import type { IconName } from "./Icon";
import { Icon } from "./Icon";

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: readonly { value: T; label: string; icon?: IconName }[];
  onChange: (value: T) => void;
}

/** Two or three choices side by side, of which one is always on. */
export function Segmented<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
  return (
    <fieldset className="bg-ink flex rounded-md border-2 border-black p-1">
      <legend className="sr-only">{label}</legend>
      {options.map((option) => (
        <label
          key={option.value}
          className="has-checked:bg-slate has-focus-visible:outline-gate text-bone/70 has-checked:text-bone flex min-h-10 grow cursor-pointer items-center justify-center gap-2 rounded-sm px-3 text-lg font-semibold transition-colors has-focus-visible:outline-3"
        >
          <input
            type="radio"
            className="sr-only"
            name={label}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          {option.icon && <Icon name={option.icon} className="size-5" />}
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}
