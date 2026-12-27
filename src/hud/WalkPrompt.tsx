import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";

interface WalkPromptProps {
  steps: number;
  /** Why to go there, when it was a tip. */
  tip?: string | undefined;
  onWalk: () => void;
  onCancel: () => void;
}

/** Confirms a walk to a far node, so a stray tap costs nobody their turn. */
export const WalkPrompt = ({ steps, tip, onWalk, onCancel }: WalkPromptProps) => (
  <div className="animate-rise flex w-full flex-wrap gap-2 sm:mx-auto sm:max-w-md">
    {tip && (
      <output className="flex w-full items-center justify-center gap-2 text-xl leading-tight font-semibold">
        <Icon name="bulb" className="text-gate size-6 shrink-0" />
        {tip}
      </output>
    )}
    <Button variant="primary" className="min-h-14 grow text-2xl" onClick={onWalk}>
      <Icon name="route" />
      Walk {steps} {steps === 1 ? "step" : "steps"}
    </Button>
    <Button className="min-h-14 px-4" aria-label="Choose another node" onClick={onCancel}>
      <Icon name="close" />
    </Button>
  </div>
);
