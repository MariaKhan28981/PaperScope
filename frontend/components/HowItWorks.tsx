const STEPS = [
  { title: "Upload", description: "Choose a research paper PDF." },
  { title: "Indexed locally", description: "Paper text and embeddings stay on this device." },
  { title: "Ask with page citations", description: "Verify answers against the source page." },
] as const;

export default function HowItWorks() {
  return (
    <section className="mb-8">
      <h2 className="mb-3 font-serif text-xl text-ink">How it works</h2>
      <ol className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <li key={step.title} className="border border-line bg-surface p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-accent">
              0{index + 1}
            </p>
            <h3 className="mt-2 text-sm font-semibold text-ink">{step.title}</h3>
            <p className="mt-1 text-sm leading-5 text-muted">{step.description}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
