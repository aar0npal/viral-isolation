import text from "../../CHANGELOG.md?raw";

export interface Point {
  /** What the point is about, if it says so. */
  name: string | null;
  text: string;
}

export interface Group {
  title: string;
  points: Point[];
}

export interface Chapter {
  title: string;
  groups: Group[];
}

/**
 * Reads the few marks that CHANGELOG.md uses: a title with an introduction, `##` chapters, `###` groups,
 * and lists whose lines may start with a name in bold.
 */
export function readChangelog(source: string): { intro: string; chapters: Chapter[] } {
  const chapters: Chapter[] = [];
  let intro = "";
  // A line that starts with nothing special carries on with the one before.
  for (const block of source.replace(/\n(?!\n|[-#] |#{2,3} )\s*/g, " ").split("\n")) {
    const line = block.trim();
    if (line.startsWith("### ")) chapters.at(-1)!.groups.push({ title: line.slice(4), points: [] });
    else if (line.startsWith("## ")) chapters.push({ title: line.slice(3), groups: [] });
    else if (line.startsWith("- ")) {
      const [, name = null, rest] = /^- (?:\*\*(.+?)\.\*\* )?(.+)$/.exec(line)!;
      chapters.at(-1)!.groups.at(-1)!.points.push({ name, text: rest! });
    } else if (line && !line.startsWith("# ")) intro = line;
  }
  return { intro, chapters };
}

export const CHANGELOG = readChangelog(text);
