import type { VillageLook } from "../session/villages";
import { VILLAGE_LOOKS, VILLAGES } from "../session/villages";
import { Segmented } from "./Segmented";

interface VillageLooksProps {
  label?: string;
  look: VillageLook;
  onChange: (look: VillageLook) => void;
}

export const VillageLooks = ({ label = "Decorations", look, onChange }: VillageLooksProps) => (
  <Segmented
    label={label}
    titled
    value={look}
    options={VILLAGE_LOOKS.map((value) => ({ value, label: VILLAGES[value] }))}
    onChange={onChange}
  />
);
