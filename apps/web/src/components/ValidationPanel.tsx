export interface ValidationResult { valid: boolean; errors: string[] }

export function ValidationBadge({ result }: { result: ValidationResult | null }) {
  if (!result) return <span className="rounded-full bg-slate-200 px-3 py-1 text-xs text-slate-700">Checking…</span>;
  return result.valid ? (
    <span className="rounded-full bg-green-100 px-3 py-1 text-xs text-green-800">✓ Valid DAG</span>
  ) : (
    <span className="rounded-full bg-red-100 px-3 py-1 text-xs text-red-800">✕ {result.errors.length} issue(s)</span>
  );
}

export default function ValidationPanel({ result }: { result: ValidationResult | null }) {
  if (!result || result.valid) return null;
  return (
    <ul className="list-disc rounded bg-red-100 p-2 pl-6 text-sm text-red-800">
      {result.errors.map((e, i) => <li key={i}>{e}</li>)}
    </ul>
  );
}
