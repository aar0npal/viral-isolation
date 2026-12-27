import { ROOM_CODE } from "../src/session/protocol";

/** What a chat shows under a shared link, where the page itself says too little. */
export function invitation(path: string): { title: string; text: string } | null {
  const room = /^\/room\/([^/]+)$/.exec(path)?.[1]?.toUpperCase();
  if (room && ROOM_CODE.test(room))
    return {
      title: `Join room ${room}`,
      text: "Your friends saved you a seat in Viral Isolation. Open the link to play.",
    };
  if (path === "/changes")
    return {
      title: "What changed since the box",
      text: "Viral Isolation is on screen now. See what is different from the board game, and tell us what you think.",
    };
  if (path === "/daily")
    return {
      title: "Today's game",
      text: "Everyone gets the same village, cards and dice today. How far will you get?",
    };
  return null;
}
