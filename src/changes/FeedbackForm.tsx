import type { SubmitEvent } from "react";
import { useEffect, useRef, useState } from "react";
import { NAME_LENGTH } from "../session/protocol";
import { Button } from "../ui/Button";
import { Check } from "../ui/Check";
import { Segmented } from "../ui/Segmented";
import { TextField } from "../ui/TextField";
import type { Letter, Topic } from "./feedback";
import { LONGEST, problemWith, TOPICS } from "./feedback";
import { watchForPerson } from "./turnstile";

const OPTIONS = (Object.keys(TOPICS) as Topic[]).map((value) => ({ value, label: TOPICS[value] }));
const NO_PERSON =
  "We could not check that you are a person. Look at your connection or ad blocker, then reload the page.";

async function send(letter: Letter): Promise<string | null> {
  const response = await fetch("/api/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(letter),
  }).catch(() => null);
  if (!response) return "Could not reach the server. Check your connection and try again.";
  if (response.ok) return null;
  const { error } = ((await response.json().catch(() => null)) ?? {}) as { error?: string };
  return error ?? "Your message did not get through. Try again in a minute.";
}

/** Goes to the team's Discord channel. The form checks for manners first, and the server checks again. */
export function FeedbackForm() {
  const [topic, setTopic] = useState<Topic>("rules");
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [maker, setMaker] = useState(false);
  const [website, setWebsite] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [state, setState] = useState<"writing" | "sending" | "sent">("writing");
  const [problem, setProblem] = useState<string | null>(null);
  const [begun, setBegun] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const check = useRef<ReturnType<typeof watchForPerson>>(null);

  const sent = state === "sent";
  // Most people only read this page, so the check waits for the first touch of the form.
  useEffect(() => {
    if (!begun || sent || !box.current) return;
    const watch = watchForPerson(box.current, setToken, () => setProblem(NO_PERSON));
    check.current = watch;
    return () => watch.stop();
  }, [begun, sent]);

  const submit = async (event: SubmitEvent) => {
    event.preventDefault();
    const draft = { topic, text, name, maker };
    const wrong = problemWith(draft);
    setProblem(wrong);
    if (wrong || !token) return;
    setState("sending");
    const error = await send({ ...draft, token, website });
    setProblem(error);
    setState(error ? "writing" : "sent");
    if (error) return check.current?.renew();
    setToken(null);
    setText("");
  };

  const waiting = begun && !token && state === "writing" && problem !== NO_PERSON;
  return (
    <section
      id="feedback"
      aria-labelledby="feedback-title"
      className="bg-night grid scroll-mt-4 gap-4 rounded-md border-2 border-black p-4 sm:p-6"
    >
      <div>
        <h2 id="feedback-title" className="text-3xl font-bold">
          Tell us what you think
        </h2>
        <p className="text-bone/75 text-lg leading-snug">
          Did we get a rule from the box wrong? Does something not work? Your message goes straight to our Discord
          channel. This site does not keep it.
        </p>
      </div>
      {sent ? (
        <div className="grid justify-items-start gap-3">
          <output className="text-gate text-2xl font-bold">Thank you! Your message has arrived.</output>
          <Button onClick={() => setState("writing")}>Write another one</Button>
        </div>
      ) : (
        <form onSubmit={(event) => void submit(event)} className="relative grid gap-4">
          <Segmented label="What is it about?" titled value={topic} options={OPTIONS} onChange={setTopic} />
          <label className="grid gap-1 font-semibold">
            Your message
            <textarea
              required
              rows={5}
              maxLength={LONGEST}
              value={text}
              onFocus={() => setBegun(true)}
              onChange={(event) => setText(event.target.value)}
              className="bg-ink w-full resize-y rounded-md border-2 border-black px-3 py-2 text-xl leading-snug font-medium"
            />
            <span className="text-bone/75 justify-self-end text-base font-medium tabular-nums">
              {text.length} / {LONGEST}
            </span>
          </label>
          <TextField
            label="Your name, if you like"
            maxLength={NAME_LENGTH}
            autoComplete="nickname"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <Check label="I helped to make the box" value={maker} onChange={setMaker} />
          {/* A trap for scripts. People never see or reach it. */}
          <div aria-hidden className="absolute top-0 -left-[200vw]">
            <input
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-label="Leave this empty"
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
            />
          </div>
          <div ref={box} />
          <p role="alert" className="text-xl font-semibold text-[#ff8a86] empty:hidden">
            {problem}
          </p>
          <Button
            type="submit"
            variant="primary"
            className="justify-self-start px-8"
            disabled={state === "sending" || waiting}
          >
            {state === "sending" ? "Sending…" : waiting ? "One moment…" : "Send"}
          </Button>
        </form>
      )}
    </section>
  );
}
