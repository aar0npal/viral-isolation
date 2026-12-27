import { Link } from "react-router";
import { buttonClass } from "../ui/Button";
import { PageHeader } from "../ui/PageHeader";
import { RuleBook } from "../ui/RuleBook";

export default function Rules() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-6">
      <PageHeader title="How to play">
        <Link to="/changes" className={buttonClass()}>
          What changed since the box
        </Link>
      </PageHeader>
      <RuleBook />
    </main>
  );
}
