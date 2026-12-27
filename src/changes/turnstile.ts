import { TURNSTILE_ACTION } from "./feedback";

/** Public, unlike the secret on the server. The first one always says yes, for a game that runs at home. */
const SITE_KEY = import.meta.env.DEV ? "1x00000000000000000000AA" : "0x4AAAAAAHD8BbV1OEJsetlJ";
const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

interface Turnstile {
  render(
    box: HTMLElement,
    options: {
      sitekey: string;
      action: string;
      theme: "dark";
      size: "flexible";
      appearance: "interaction-only";
      callback: (token: string) => void;
      "expired-callback": () => void;
      "error-callback": () => boolean;
    },
  ): string;
  reset(widget: string): void;
  remove(widget: string): void;
}

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let loading: Promise<Turnstile> | null = null;

/** Only whoever writes feedback loads this script. A failed try may be repeated. */
function loadTurnstile(): Promise<Turnstile> {
  loading ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.addEventListener("load", () =>
      window.turnstile ? resolve(window.turnstile) : reject(new Error("Turnstile did not start.")),
    );
    script.addEventListener("error", () => {
      script.remove();
      loading = null;
      reject(new Error("Turnstile did not load."));
    });
    document.head.append(script);
  });
  return loading;
}

/** Quietly checks for a person, and only shows itself when it is not sure. Returns how to stop and start over. */
export function watchForPerson(box: HTMLElement, onToken: (token: string | null) => void, onFail: () => void) {
  let widget: string | null = null;
  let gone = false;
  loadTurnstile().then((turnstile) => {
    if (gone) return;
    widget = turnstile.render(box, {
      sitekey: SITE_KEY,
      action: TURNSTILE_ACTION,
      theme: "dark",
      size: "flexible",
      appearance: "interaction-only",
      callback: onToken,
      "expired-callback": () => onToken(null),
      "error-callback": () => {
        onFail();
        return true;
      },
    });
  }, onFail);
  return {
    /** A token works once. */
    renew() {
      onToken(null);
      if (widget) window.turnstile?.reset(widget);
    },
    stop() {
      gone = true;
      if (widget) window.turnstile?.remove(widget);
    },
  };
}
