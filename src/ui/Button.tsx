import type { ComponentProps } from "react";

const VARIANTS = {
  primary: "bg-blood text-white enabled:hover:bg-[#d92229]",
  ghost: "bg-slate text-bone enabled:hover:bg-[#3a3648]",
  danger: "bg-night text-[#ff8a86] enabled:hover:bg-[#3a1418]",
};

export type ButtonVariant = keyof typeof VARIANTS;

export const buttonClass = (variant: ButtonVariant = "ghost", className = "") =>
  `inline-flex min-h-11 items-center justify-center gap-2 rounded-md border-2 border-black px-4 text-xl font-semibold shadow-ink transition-[transform,box-shadow,background-color] duration-150 ease-out select-none enabled:active:translate-y-0.75 enabled:active:shadow-none disabled:opacity-40 ${VARIANTS[variant]} ${className}`;

export function Button({
  variant = "ghost",
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant }) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}
