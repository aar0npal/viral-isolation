/* Keeps insults and adverts out of the feedback. It runs in the form, to say so kindly, and again on the server. */

/** Beginnings of words that have no harmless use in feedback about a game. English and Filipino. */
const RUDE_STARTS =
  /^(?:fuck|motherf|shit(?!ake)|bullshit|bitch|cunt|asshole|dickhead|whore|slut|bastard|wank|nigg(?:a|er)|fagg?ot|retard(?:$|ed|s)|porn|putang|tangina|tanginamo|pukina|puking|gago|gaga$|tarantado|ulol|bobo$|inutil|pakyu|kantot|hindot|leche$|punyeta|burat|supot$)/;
/** Rude only as a whole word: "Dickens", "assets", "puke" and "titan" may stay. */
const RUDE_WORDS = new Set([
  "ass",
  "dick",
  "cock",
  "pussy",
  "fag",
  "wtf",
  "stfu",
  "kys",
  "tits",
  "puta",
  "puki",
  "tite",
]);
/** For words with something between their letters. */
const HIDDEN = /f+u+c+k|b+i+t+c+h|t+a+n+g+i+n+a|n+i+g+g+(?:a|e+r)|p+u+t+a+n+g/;

const LOOKALIKES: Record<string, string> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "@": "a",
  $: "s",
  "!": "i",
};

const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}|\p{Cf}/gu, "")
    .replace(/[013457@$!](?=[\p{L}*@$!])|(?<=\p{L})[013457@$]/gu, (sign) => LOOKALIKES[sign] ?? sign);

/** "fuuuuck" and "fuck" are the same word. Two of a letter may be right, as in "ass". */
const shorten = (word: string) => [word, word.replace(/(.)\1{2,}/g, "$1$1"), word.replace(/(.)\1+/g, "$1")];

const isRude = (word: string) => shorten(word).some((form) => RUDE_STARTS.test(form) || RUDE_WORDS.has(form));

export function isProfane(text: string): boolean {
  const words = plain(text)
    .split(/[^\p{L}]+/u)
    .filter(Boolean);
  if (words.some(isRude)) return true;
  // "f u c k" and "f.u.c.k": letters on their own, next to each other.
  const spelled = plain(text).match(/(?<!\p{L})\p{L}(?:[^\p{L}\n]{1,2}\p{L}(?!\p{L})){2,}/gu) ?? [];
  return spelled.some((run) => HIDDEN.test(run.replace(/[^\p{L}]/gu, "")));
}

const LINK = /https?:|www\.|discord\.gg|\b[a-z0-9-]+\.(?:com|net|org|io|gg|ru|xyz|shop|top|me|ph|co)\b/i;

/** The same few letters over and over, or a wall of capitals. */
function isNoise(text: string): boolean {
  if (/(.)\1{9,}/su.test(text)) return true;
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  return words.length >= 8 && new Set(words).size / words.length < 0.3;
}

/** Why this text cannot go, in words for whoever wrote it. */
export function complaint(text: string): string | null {
  if (isProfane(text)) return "Please say it without swear words.";
  if (LINK.test(text)) return "Please leave out links.";
  if (isNoise(text)) return "Please write it in normal sentences.";
  return null;
}
