import { useCallback, useMemo, useState } from "react";
import { useSettings } from "../../Contexts/SettingsContexts";
import { useDrumRackStore } from "../../store/useDrumRackStore";
import { usePatternStore } from "../../store/usePatternStore";
import { usePlaylistStore } from "../../store/usePlaylistStore";
import { soundBank } from "../Samples/useSoundBank";

const drums = soundBank.drumKits.electronic.sounds;
const defaults = [
  ["Kick", drums.kick.url],
  ["Snare", drums.snare.url],
  ["HiHat", drums.hihat_closed.url],
  ["Clap", drums["basic clap"].url],
];

export function useDatas() {
  const count = useSettings()?.settings.channels ?? 0;
  const { patterns, selectedPatternID } = usePatternStore();
  const { instrumentList, numSteps } = useDrumRackStore();
  const { cells, width, height, CELL_SIZE } = usePlaylistStore();
  const [currentProjectId, setCurrentProjectId] = useState(0);

  const DEFAULT_INSTRUMENTS = useMemo(
    () => Array.from({ length: count }, (_, index) => defaults[index]?.[0] ?? `Channel ${index + 1}`),
    [count]
  );
  const initializeInstrumentList = useCallback(() => Object.fromEntries(
    DEFAULT_INSTRUMENTS.map((name, index) => {
      const sampleUrl = defaults[index]?.[1] ?? null;
      return [name, {
        name, sampleUrl, muted: false, slot: index + 1, volume: 5, fx: null,
        grids: Object.fromEntries(patterns.map(({ id }) => [id, Array(numSteps).fill(false)])),
        pianoData: {},
        sample: { id: null, url: sampleUrl, urls: sampleUrl ? { C4: sampleUrl } : {}, name },
        fileName: sampleUrl?.split("/").pop() ?? null,
      }];
    })
  ), [DEFAULT_INSTRUMENTS, patterns, numSteps]);

  return {
    numSteps, setNumSteps,
    CELL_SIZE,
    initLength: patterns.length, selectedPatternID,
    cells, setCells,
    width, setWidth,
    height, setHeight,
    currentProjectId, setCurrentProjectId,
    DEFAULT_INSTRUMENTS, initializeInstrumentList,
    instrumentList, setInstrumentList,
  };
}

const valueFor = (value, previous) => typeof value === "function" ? value(previous) : value;
const setNumSteps = (value) => {
  const rack = useDrumRackStore.getState();
  rack.setNumSteps(valueFor(value, rack.numSteps));
};
const setInstrumentList = (value) => {
  const rack = useDrumRackStore.getState();
  rack.setInstrumentList(valueFor(value, rack.instrumentList));
};
const setCells = (value) => {
  usePlaylistStore.setState(({ cells }) => ({ cells: valueFor(value, cells) }));
};
const setWidth = (value) => {
  const playlist = usePlaylistStore.getState();
  playlist.setWidth(valueFor(value, playlist.width));
  playlist.commitResize();
};
const setHeight = (value) => {
  const playlist = usePlaylistStore.getState();
  playlist.setHeight(valueFor(value, playlist.height));
  playlist.commitResize();
};

export default useDatas;
