import { useCallback, useEffect, useRef } from "react";
import { usePatternStore } from "../../store/usePatternStore";
import { useDrumRackStore } from "../../store/useDrumRackStore";
import { getProjectEditSession, useEditHistory } from "../History/useEditHistory";

export function usePianoRollNotes(instrumentName, patternID) {
  const activeInstrument = useDrumRackStore((s) => s.activeInstrumentName);
  const activePatternID = usePatternStore((s) => s.selectedPatternID);
  const selectedInstrument = instrumentName || activeInstrument;
  const selectedPatternID = patternID ?? activePatternID;
  const setInstrumentList = useDrumRackStore((s) => s.setInstrumentList);
  const instrumentList    = useDrumRackStore((s) => s.instrumentList);
  const recordEdit = useEditHistory();
  const gesture = useRef(null);
  const finishNoteGesture = useCallback(() => {
    const edit = gesture.current;
    gesture.current = null;
    if (edit) recordEdit("pianoRoll/gesture", { notes: edit.before }, { notes: edit.after }, edit.restore, edit.session);
  }, [recordEdit]);

  useEffect(() => {
    window.addEventListener("mouseup", finishNoteGesture);
    window.addEventListener("blur", finishNoteGesture);
    return () => {
      window.removeEventListener("mouseup", finishNoteGesture);
      window.removeEventListener("blur", finishNoteGesture);
      finishNoteGesture();
    };
  }, [finishNoteGesture, selectedInstrument, selectedPatternID]);

  // ── Lecture ───────────────────────────────────────────────────────────────
  const getNotes = useCallback(() => {
    if (!selectedInstrument || selectedPatternID == null) return [];
    return instrumentList[selectedInstrument]?.pianoData?.[selectedPatternID] ?? [];
  }, [instrumentList, selectedInstrument, selectedPatternID]);

  // ── Écriture atomique avec historique ─────────────────────────────────────
  const setNotes = useCallback((updater, group = false) => {
    if (!selectedInstrument || selectedPatternID == null) return;
    const inst = useDrumRackStore.getState().instrumentList[selectedInstrument];
    if (!inst) return;

    const prevNotes = inst.pianoData?.[selectedPatternID] ?? [];
    const nextNotes = typeof updater === "function" ? updater(prevNotes) : updater;

    // Pas de changement → bail out
    if (
      prevNotes === nextNotes ||
      (prevNotes.length === nextNotes.length && prevNotes.every((v, i) => v === nextNotes[i]))
    ) return;

    const applyNotes = (notes) => {
      const current = useDrumRackStore.getState().instrumentList;
      const target  = current[selectedInstrument];
      if (!target) return;
      setInstrumentList({
        ...current,
        [selectedInstrument]: {
          ...target,
          pianoData: { ...target.pianoData, [selectedPatternID]: notes },
        },
      });
    };

    const restore = ({ notes }) => applyNotes(notes);
    if (!group || gesture.current?.instrument !== selectedInstrument ||
        gesture.current?.pattern !== selectedPatternID ||
        gesture.current?.session !== getProjectEditSession()) finishNoteGesture();

    applyNotes(nextNotes);

    if (group) {
      gesture.current ??= {
        instrument: selectedInstrument, pattern: selectedPatternID,
        before: prevNotes, restore, session: getProjectEditSession(),
      };
      gesture.current.after = nextNotes;
    } else {
      recordEdit("pianoRoll/notes", { notes: prevNotes }, { notes: nextNotes }, restore);
    }
  }, [selectedInstrument, selectedPatternID, setInstrumentList, recordEdit, finishNoteGesture]);

  // ── Actions métier ────────────────────────────────────────────────────────
  const addNote = useCallback((note) => {
    setNotes((prev) => [...prev, note]);
  }, [setNotes]);

  const removeNote = useCallback((noteId) => {
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
  }, [setNotes]);

  const updateNote = useCallback((noteId, patch) => {
    setNotes((prev) => prev.map((n) => n.id === noteId ? { ...n, ...patch } : n));
  }, [setNotes]);

  const clearNotes = useCallback(() => {
    setNotes([]);
  }, [setNotes]);

  const filterNotesInRange = useCallback((maxCols) => {
    setNotes((prev) => prev.filter((n) => n.start < maxCols));
  }, [setNotes]);

  return { getNotes, setNotes, addNote, removeNote, updateNote, clearNotes, filterNotesInRange };
}
