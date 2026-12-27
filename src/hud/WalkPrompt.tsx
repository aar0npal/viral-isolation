import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";

interface WalkPromptProps {
  steps: number;
  onWalk: () => void;
  onCancel: () => void;
}

/** Confirms a walk to a far node, so a stray tap costs nobody their turn. */
export const WalkPrompt = ({ steps, onWalk, onCancel }: WalkPromptProps) => (
  <div className="animate-rise flex w-full gap-2 sm:mx-auto sm:max-w-md">
    <Button variant="primary" className="min-h-14 grow text-2xl" onClick={onWalk}>
      <Icon name="route" />
      Walk {steps} steps
    </Button>
    <Button className="min-h-14 px-4" aria-label="Choose another node" onClick={onCancel}>
      <Icon name="close" />
    </Button>
  </div>
);
