import { useState } from "react";
import { Link } from "react-router";
import { Button, buttonClass } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { Icon } from "../ui/Icon";
import { SettingsForm } from "./SettingsForm";

export function Menu({
  code,
  onLeave,
  onPhoto,
}: {
  code?: string | undefined;
  onPhoto: () => void;
  onLeave: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button className="min-w-11 px-2.5 sm:px-4" aria-label="Menu" onClick={() => setOpen(true)}>
        <Icon name="menu" />
      </Button>
      {open && (
        <Dialog title={code ? `Room ${code}` : "Menu"} onClose={() => setOpen(false)}>
          <SettingsForm />
          <div className="mt-5 grid gap-2">
            <Button
              onClick={() => {
                setOpen(false);
                onPhoto();
              }}
            >
              <Icon name="camera" />
              Photo mode
            </Button>
            <Link to="/rules" target="_blank" className={buttonClass()}>
              Read the rules
            </Link>
            <Button variant="danger" onClick={onLeave}>
              Leave game
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
