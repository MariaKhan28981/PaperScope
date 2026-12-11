"use client";

import { useEffect, useState } from "react";
import { ScanText, SearchCode, PenLine, Check, Loader2 } from "lucide-react";

const STEPS = [
  { label: "Extracting paper text & citations…", icon: ScanText },
  { label: "Researcher Agent searching chunk embeddings…", icon: SearchCode },
  { label: "Writer Agent generating response…", icon: PenLine },
] as const;

/**
 * Purely a presentational progress simulation: the backend answers in one
 * round trip (research -> write), it doesn't stream per-step status. This
 * advances through the same stages the pipeline actually performs, timed
 * to roughly match typical latency, and simply holds on the final step
 * until the real response arrives (the parent unmounts this component
 * once `thinking` flips back to false).
 */
export default function AgentLoader() {
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const t1 = setTimeout(() => setActiveStep(1), 900);
    const t2 = setTimeout(() => setActiveStep(2), 2200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  return (
    <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
      <div className="space-y-3">
        {STEPS.map((step, i) => {
          const Icon = step.icon;
          const done = i < activeStep;
          const current = i === activeStep;

          return (
            <div key={step.label} className="flex items-center gap-3">
              <div
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors ${
                  done
                    ? "bg-emerald-500/15 text-emerald-400"
                    : current
                    ? "bg-amber-400/15 text-amber-400"
                    : "bg-slate-800 text-slate-600"
                }`}
              >
                {done ? (
                  <Check className="h-3.5 w-3.5" />
                ) : current ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Icon className="h-3 w-3" />
                )}
              </div>

              <div className="flex-1">
                <p
                  className={`text-xs transition-colors ${
                    done
                      ? "text-slate-500 line-through decoration-slate-700"
                      : current
                      ? "text-slate-200"
                      : "text-slate-600"
                  }`}
                >
                  {step.label}
                </p>
                {current && (
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                    <div className="h-full w-full animate-shimmer bg-shimmer bg-[length:200%_100%]" />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
