import { sfx } from "./sfx";

/** One quiet tick for every button and link, so no component has to remember it. */
export function clickSounds() {
  document.addEventListener("click", ({ target }) => {
    if (target instanceof Element && target.closest("button, a, label")) sfx.play("click");
  });
}
