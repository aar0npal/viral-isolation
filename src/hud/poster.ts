import type { GameView, Player } from "../engine";
import { survivors, viral } from "../engine";
import { portraitSrc } from "../ui/Portrait";

const WIDTH = 1080;
const HEIGHT = 1350;
const BODY = '"Barlow Condensed", sans-serif';
const TITLE = '"House of Terror", sans-serif';

async function picture(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

function fate(player: Player): { text: string; color: string } {
  if (player.role === "viral") {
    return { text: `${player.infections} infected`, color: "#4fae3a" };
  }
  if (player.escaped) return { text: "Escaped", color: "#d8cf3a" };
  return { text: player.dead ? "Killed" : "Infected", color: "#ff8a86" };
}

/** Draws the result as a film poster, in a shape that phones show whole. */
export async function drawPoster(view: GameView): Promise<Blob | null> {
  const viralWon = view.phase.kind === "over" && view.phase.winner === "viral";
  const cast = [...survivors(view), viral(view)];
  const [board, faces] = await Promise.all([
    picture("/board.webp"),
    Promise.all(
      cast.map((player) =>
        picture(portraitSrc(player.role, player.look, player.role === "survivor" && (player.infected || player.dead))),
      ),
    ),
    document.fonts.load(`100px ${TITLE}`),
    document.fonts.load(`700 40px ${BODY}`),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const pen = canvas.getContext("2d");
  if (!pen) return null;

  pen.fillStyle = "#0b0a0f";
  pen.fillRect(0, 0, WIDTH, HEIGHT);
  pen.globalAlpha = 0.55;
  pen.drawImage(board, (WIDTH - HEIGHT) / 2, 0, HEIGHT, HEIGHT);
  pen.globalAlpha = 1;
  const shade = pen.createLinearGradient(0, 0, 0, HEIGHT);
  shade.addColorStop(0, "#0b0a0fdd");
  shade.addColorStop(0.35, viralWon ? "#1d2a1b88" : "#1c223088");
  shade.addColorStop(0.72, "#0b0a0fee");
  shade.addColorStop(1, "#0b0a0f");
  pen.fillStyle = shade;
  pen.fillRect(0, 0, WIDTH, HEIGHT);

  const write = (text: string, x: number, y: number, font: string, color: string, widest = WIDTH - 120) => {
    pen.font = font;
    pen.textAlign = "center";
    pen.lineJoin = "round";
    pen.strokeStyle = "#000";
    pen.lineWidth = 14;
    pen.strokeText(text, x, y, widest);
    pen.fillStyle = color;
    pen.fillText(text, x, y, widest);
  };

  write("Viral Isolation", WIDTH / 2, 150, `84px ${TITLE}`, "#fff");
  write(
    viralWon ? "The Viral wins" : "They got out",
    WIDTH / 2,
    1130,
    `150px ${TITLE}`,
    viralWon ? "#4fae3a" : "#d8cf3a",
  );
  write(`after ${view.round} ${view.round === 1 ? "round" : "rounds"}`, WIDTH / 2, 1215, `600 54px ${BODY}`, "#e8e0d0");

  // The hunter stands behind, twice as large, and the survivors in a row in front.
  const hunter = faces.at(-1)!;
  pen.drawImage(hunter, WIDTH / 2 - 230, 190, 460, 460);
  const row = cast.slice(0, -1);
  const gap = WIDTH / row.length;
  const size = Math.min(250, gap - 20);
  row.forEach((player, i) => {
    const x = gap * (i + 0.5);
    pen.drawImage(faces[i]!, x - size / 2, 610, size, size);
    const { text, color } = fate(player);
    write(player.name, x, 610 + size + 48, `700 46px ${BODY}`, "#fff", gap - 24);
    write(text, x, 610 + size + 96, `600 38px ${BODY}`, color, gap - 24);
  });
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}
