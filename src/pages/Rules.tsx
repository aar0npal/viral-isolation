import { PageHeader } from "../ui/PageHeader";
import { RuleBook } from "../ui/RuleBook";

export default function Rules() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-6">
      <PageHeader title="How to play" />
      <RuleBook />
    </main>
  );
}
