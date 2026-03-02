/** The shortcut for a button. Hidden on touch screens, which have no keys to press. */
export const Key = ({ children }: { children: string }) => (
  <kbd
    aria-hidden
    className="hidden rounded-sm border border-current/40 px-1.5 font-sans text-base leading-tight opacity-70 pointer-fine:inline"
  >
    {children}
  </kbd>
);
