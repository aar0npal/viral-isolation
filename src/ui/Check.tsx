interface CheckProps {
  label: string;
  value: boolean;
  onChange: (on: boolean) => void;
}

export const Check = ({ label, value, onChange }: CheckProps) => (
  <label className="flex min-h-11 items-center gap-3 leading-tight">
    <input
      type="checkbox"
      checked={value}
      onChange={(event) => onChange(event.target.checked)}
      className="accent-blood size-5 shrink-0"
    />
    {label}
  </label>
);
