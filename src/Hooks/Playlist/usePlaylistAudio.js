import { useEffect, useRef } from "react";
import * as Tone from "tone";
import { usePlayContext } from "../../Contexts/PlayContext";
import { useSampleContext } from "../../Contexts/ChannelProvider";
import { useDrumRackStore } from "../../store/useDrumRackStore";
import { usePatternStore } from "../../store/usePatternStore";
import { usePlaylistStore } from "../../store/usePlaylistStore";
import { rowToNoteName } from "../../Components/Utils/noteUtils";

export function usePlaylistAudio() {
  const { isPlaying, playMode } = usePlayContext();
  const { getSampler } = useSampleContext();
  const activeColRef = useRef(null);

  useEffect(() => {
    if (!isPlaying || playMode !== "Song") return;

    const transport = Tone.Transport;
    let column = 0;
    let step = 0;
    const eventId = transport.scheduleRepeat((time) => {
      const { cells, width, height } = usePlaylistStore.getState();
      const { instrumentList, numSteps } = useDrumRackStore.getState();
      const { patterns } = usePatternStore.getState();
      if (!Number.isInteger(width) || width < 1 ||
          !Number.isInteger(numSteps) || numSteps < 1) return;

      column %= width;
      if (step >= numSteps) step = 0;
      activeColRef.current = column;

      const patternIDs = new Set();
      for (let row = 0; row < height; row++) {
        const cell = cells[row * width + column];
        // Les sauvegardes numériques stockent l'ID + 1. Les IDs texte sont stockés tels quels.
        const id = typeof cell === "number" ? (cell === 0 ? null : cell - 1) : cell;
        if (id != null && patterns.some((pattern) => pattern.id === id)) patternIDs.add(id);
      }

      const stepDuration = Tone.Time("16n").toSeconds();
      for (const [name, channel] of Object.entries(instrumentList)) {
        if (channel.muted) continue;
        const sampler = getSampler(name);
        if (!sampler?.loaded) continue;

        for (const id of patternIDs) {
          if (channel.grids?.[id]?.[step]) {
            sampler.triggerAttackRelease("C4", "4n", time);
          }
          for (const note of channel.pianoData?.[id] ?? []) {
            if (note?.start !== step || !Number.isFinite(note.length) || note.length <= 0) continue;
            sampler.triggerAttackRelease(
              rowToNoteName(note.row),
              note.length * stepDuration,
              time,
              note.velocity ?? 1
            );
          }
        }
      }

      step++;
      if (step === numSteps) {
        step = 0;
        column = (column + 1) % width;
      }
    }, "16n", 0);

    if (transport.state !== "started") transport.start();
    return () => {
      transport.clear(eventId);
      activeColRef.current = null;
    };
  }, [getSampler, isPlaying, playMode]);

  return { activeColRef };
}
