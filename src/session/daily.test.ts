import { describe, expect, test } from "bun:test";
import { createGame } from "../engine";
import { dailySetup, dailyStreak, dayOf, daysBefore, minutesLeft, monthOf } from "./daily";

const played = (...days: string[]) =>
  days.map((daily) => ({ role: "survivor" as const, won: true, rounds: 8, medals: [], daily }));

describe("the daily game", () => {
  test("is the same for everyone, and new every day", () => {
    expect(dailySetup("2026-04-09")).toEqual(dailySetup("2026-04-09"));
    expect(dailySetup("2026-04-09").seed).not.toBe(dailySetup("2026-04-10").seed);
  });

  test("always makes a legal game with one person in it", () => {
    for (let i = 0; i < 60; i++) {
      const { seats, seed } = dailySetup(daysBefore("2026-06-30", i));
      expect(() => createGame(seats, seed)).not.toThrow();
      expect(seats.filter((seat) => !seat.bot)).toHaveLength(1);
      expect(new Set(seats.map((seat) => seat.name)).size).toBe(seats.length);
    }
  });

  test("makes you the Viral on Sundays only", () => {
    const you = (day: string) => dailySetup(day).seats.find((seat) => !seat.bot)!.role;
    expect(you("2026-04-12")).toBe("viral");
    expect(you("2026-04-13")).toBe("survivor");
  });

  test("days follow the calendar", () => {
    expect(dayOf(new Date(2026, 3, 9))).toBe("2026-04-09");
    expect(daysBefore("2026-03-01", 1)).toBe("2026-02-28");
    expect(monthOf("2028-02-10")).toHaveLength(29);
    expect(monthOf("2026-12-10").at(-1)).toBe("2026-12-31");
  });

  test("the next game comes at midnight", () => {
    expect(minutesLeft(new Date(2026, 11, 31, 22, 30))).toBe(90);
    expect(minutesLeft(new Date(2026, 3, 9, 23, 59, 30))).toBe(1);
  });

  test("a streak survives until today is over", () => {
    const today = "2026-04-09";
    expect(dailyStreak([], today)).toBe(0);
    expect(dailyStreak(played("2026-04-08", "2026-04-07"), today)).toBe(2);
    expect(dailyStreak(played("2026-04-07", "2026-04-08", "2026-04-09"), today)).toBe(3);
    expect(dailyStreak(played("2026-04-07"), today)).toBe(0);
  });
});
