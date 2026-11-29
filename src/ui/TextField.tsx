import type { ComponentProps } from "react";

interface TextFieldProps extends ComponentProps<"input"> {
  label: string;
  inputClass?: string;
}

/** `className` styles the label, `inputClass` the box. */
export const TextField = ({ label, className = "", inputClass = "", ...props }: TextFieldProps) => (
  <label className={`grid gap-1 font-semibold ${className}`}>
    {label}
    <input
      className={`bg-ink min-h-13 w-full min-w-0 rounded-md border-2 border-black px-3 text-2xl font-medium ${inputClass}`}
      {...props}
    />
  </label>
);
