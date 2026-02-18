import { Link } from "react-router";
import { buttonClass } from "../ui/Button";

export default function NotFound() {
  return (
    <main className="grid h-dvh place-items-center p-5 text-center">
      <div>
        <h1 className="mb-4 text-4xl font-bold">This path is a dead end.</h1>
        <Link to="/" className={buttonClass("primary")}>
          Main menu
        </Link>
      </div>
    </main>
  );
}
