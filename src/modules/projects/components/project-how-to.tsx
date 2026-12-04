import type { HowToStep } from "../project.types";

export function ProjectHowTo({ steps }: { steps: HowToStep[] }) {
  return (
    <ol className="relative space-y-10 border-l border-border pl-8">
      {steps.map((step, i) => (
        <li key={i} className="relative">
          <span className="absolute -left-[49px] grid h-8 w-8 place-items-center rounded-full border border-border bg-bg font-pixel text-xs text-accent">
            {i + 1}
          </span>
          <h3 className="text-lg font-semibold">{step.title}</h3>
          {step.body && <p className="prose-body mt-2 text-muted">{step.body}</p>}
          {step.image && (
            <img
              src={step.image}
              alt={step.title}
              loading="lazy"
              className="mt-4 w-full max-w-2xl rounded-2xl border border-border"
            />
          )}
        </li>
      ))}
    </ol>
  );
}
