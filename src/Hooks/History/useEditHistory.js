import { useCallback } from "react";
import { useHistoryContext } from "../../Contexts/HistoryProvider";

let projectSession = 0;

export function invalidateProjectEdits() {
  projectSession++;
}

export const getProjectEditSession = () => projectSession;

export function useEditHistory() {
  const { dispatchAction } = useHistoryContext();

  return useCallback((type, before, after, restore, session = projectSession) => {
    if (session !== projectSession) return;
    if (Object.keys(before).every((key) => Object.is(before[key], after[key]))) return;
    const restoreCurrentProject = (snapshot) => {
      if (session === projectSession) restore(snapshot);
    };

    dispatchAction({
      type,
      apply: () => restoreCurrentProject(after),
      revert: () => restoreCurrentProject(before),
    });
  }, [dispatchAction]);
}
