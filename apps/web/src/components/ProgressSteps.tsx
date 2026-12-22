const STEPS = ["Understanding your request", "Extracting steps", "Building the graph", "Validating the DAG"];

export default function ProgressSteps({ active }: { active: number }) {
  return (
    <ul className="space-y-1 text-sm">
      {STEPS.map((s, i) => (
        <li key={s} className={i < active ? "text-green-600" : i === active ? "font-medium" : "opacity-40"}>
          {i < active ? "✓" : i === active ? "●" : "○"} {s}{i === active ? "…" : ""}
        </li>
      ))}
    </ul>
  );
}
