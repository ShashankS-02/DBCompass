import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createAssessment } from "../api/assessments";
import type { Sample } from "../api/catalog";

/** Run a sample scenario as a normal assessment and open its results. */
export function useRunSample() {
  const navigate = useNavigate();
  const [runningId, setRunningId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async (sample: Sample) => {
      setRunningId(sample.id);
      setError(null);
      try {
        const result = await createAssessment({
          mode: "expert",
          migrating: sample.migrating,
          answers: { "app.name": sample.title, ...sample.answers },
          priorities: sample.priorities,
        });
        navigate(`/assessments/${result.id}`);
      } catch (runError) {
        setError(runError instanceof Error ? runError.message : "The sample could not be run");
      } finally {
        setRunningId(null);
      }
    },
    [navigate],
  );

  return { run, runningId, error };
}
