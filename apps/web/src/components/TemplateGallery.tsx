import { instantiate, TEMPLATES } from "@/lib/templates";
import type { Workflow } from "@/types/workflow";

export default function TemplateGallery({ onPick }: { onPick: (w: Workflow) => void }) {
  return (
    <section className="space-y-3">
      <h2 className="font-semibold">Start from a template</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {TEMPLATES.map((t) => (
          <button key={t.key} onClick={() => onPick(instantiate(t))} className="rounded-lg border p-3 text-left hover:bg-slate-50 dark:hover:bg-slate-900">
            <span className="text-xs uppercase opacity-60">{t.category}</span>
            <p className="font-medium">{t.title}</p>
            <p className="text-xs opacity-70">{t.description}</p>
          </button>
        ))}
      </div>
    </section>
  );
}
