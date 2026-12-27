import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router";
import { OnlineSession } from "../session/online";
import { NAME_LENGTH, ROOM_CODE } from "../session/protocol";
import { OnlineTable } from "../setup/OnlineTable";
import { Button, buttonClass } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { PageHeader } from "../ui/PageHeader";
import { rememberName, savedName } from "../ui/playerName";
import { TextField } from "../ui/TextField";

export default function Room() {
  const code = useParams().code?.toUpperCase() ?? "";
  const [name, setName] = useState(savedName);
  if (!ROOM_CODE.test(code)) return <Navigate to="/online" replace />;
  if (!name) return <Introduce code={code} onName={setName} />;
  return <Connection key={code} code={code} name={name} />;
}

/** For friends who follow an invitation and have never played here. */
function Introduce({ code, onName }: { code: string; onName: (name: string) => void }) {
  const [name, setName] = useState("");
  return (
    <main className="mx-auto grid max-w-lg content-start gap-6 px-4 py-6">
      <PageHeader title={`Room ${code}`} />
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          rememberName(name.trim());
          onName(name.trim());
        }}
      >
        <TextField
          label="What should your friends call you?"
          className="text-2xl"
          value={name}
          maxLength={NAME_LENGTH}
          autoComplete="nickname"
          onChange={(event) => setName(event.target.value)}
        />
        <Button type="submit" variant="primary" className="min-h-14 text-2xl" disabled={name.trim() === ""}>
          <Icon name="door" />
          Go in
        </Button>
      </form>
    </main>
  );
}

function Connection({ code, name }: { code: string; name: string }) {
  const navigate = useNavigate();
  const [session] = useState(() => new OnlineSession(code, name));
  useEffect(() => {
    session.open();
    return () => session.close();
  }, [session]);
  const leave = () => {
    session.leave();
    void navigate("/");
  };
  return (
    <OnlineTable
      session={session}
      onLeave={leave}
      wayOut={
        <Link to="/online" className={buttonClass("primary", "min-h-14 text-2xl")}>
          Find another room
        </Link>
      }
    />
  );
}
