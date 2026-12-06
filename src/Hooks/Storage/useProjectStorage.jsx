import { useState, useRef } from "react";
import { makePortable, readProjects, writeProjects, dimension } from "./projectPersistence";
import { getProjectSounds, setProjectSounds } from "../Samples/useSoundBank";
import { useSampleContext } from "../../Contexts/ChannelProvider";
import { useSettings } from "../../Contexts/SettingsContexts";
import { useDrumRackStore } from "../../store/useDrumRackStore";
import { usePatternStore, colorByIndex } from "../../store/usePatternStore";
import { usePlaylistStore } from "../../store/usePlaylistStore";

const DEFAULT_WINDOWS = {
  "Drum Rack": true,
  "Pattern Selector": true,
  "Piano Roll": true,
  Playlist: true,
  FXChain: true,
};

export function useProjectStorage() {
  const [projects, setProjects] = useState(() => {
    try { return readProjects(); } catch { return []; }
  });
  const [currentProjectId, setCurrentProjectId] = useState(null);
  const [openComponents, setOpenComponents] = useState(DEFAULT_WINDOWS);
  const [notes, setNotes] = useState([]);
  const [selectedSoundId, setSelectedSoundId] = useState("");
  const [projectError, setProjectError] = useState("");
  const [projectBusy, setProjectBusy] = useState(false);
  const busy = useRef(false);
  const samples = useSampleContext();
  const defaultCount = useSettings()?.settings.channels ?? 0;

  async function run(operation, task) {
    if (busy.current) return false;
    busy.current = true;
    setProjectBusy(true);
    setProjectError("");
    try {
      return await task();
    } catch (error) {
      setProjectError(error?.name === "QuotaExceededError"
        ? "Stockage du navigateur plein. Le projet précédent a été conservé."
        : `${operation} : ${error.message}`);
      return false;
    } finally {
      busy.current = false;
      setProjectBusy(false);
    }
  }

  function persist(next) {
    writeProjects(next);
    setProjects(next);
  }

  function snapshot() {
    const { patterns, selectedPatternID } = usePatternStore.getState();
    const { instrumentList, numSteps } = useDrumRackStore.getState();
    const { width, height, cells } = usePlaylistStore.getState();
    return {
      patterns, selectedPatternID, instrumentList, numSteps, width, height, cells,
      openComponents, notes, selectedSoundId, audioObjects: getProjectSounds(),
    };
  }

  async function restore(project) {
    const patterns = Array.isArray(project.patterns) ? project.patterns.filter((pattern) => pattern?.id != null) : [];
    const selectedPatternID = patterns.some(({ id }) => id === project.selectedPatternID)
      ? project.selectedPatternID
      : patterns[0]?.id ?? null;
    const width = dimension(project.width, 16);
    const height = dimension(project.height, 8);
    const cells = Array.from({ length: width * height }, (_, index) => {
      const cell = project.cells?.[index];
      return cell === 0 || cell == null ? null : cell;
    });
    let missingSamples = 0;
    const instrumentList = Object.fromEntries(
      Object.entries(project.instrumentList ?? {}).filter(([, channel]) => channel && typeof channel === "object")
        .map(([name, { sampler, ...channel }]) => {
          const source = channel.sampleUrl || channel.sample?.url;
          const url = typeof source === "string" ? source : null;
          const expired = url?.startsWith("blob:");
          if (expired) missingSamples++;
          return [name, {
            ...channel, name, grids: channel.grids ?? {},
            ...(expired ? { sample: null } : {}),
            sampleUrl: expired ? null : url,
          }];
        })
    );

    const rack = useDrumRackStore.getState();
    for (const name of Object.keys(rack.instrumentList)) samples?.unloadSample(name);
    rack.resetInstruments(instrumentList);
    rack.setNumSteps(Number.isFinite(project.numSteps) ? Math.trunc(project.numSteps) : 16);
    usePatternStore.setState({ patterns, selectedPatternID });
    usePlaylistStore.setState({ width, height, cells, pendingWidth: width, pendingHeight: height });
    const bank = Object.fromEntries(Object.entries(project.audioObjects ?? {})
      .filter(([, sound]) => {
        if (typeof sound?.url !== "string" || !sound.url.startsWith("blob:")) return true;
        missingSamples++;
        return false;
      }));
    setProjectSounds(bank);
    setSelectedSoundId(project.selectedSoundId ?? "");
    setNotes(Array.isArray(project.notes) ? project.notes : []);
    setOpenComponents({ ...DEFAULT_WINDOWS, ...project.openComponents });
    setCurrentProjectId(project.id);

    const result = await Promise.allSettled(Object.entries(instrumentList)
      .filter(([, channel]) => channel.sampleUrl && samples)
      .map(([name, channel]) => samples.loadSample(name, channel.sampleUrl)));
    const failed = result.filter((item) => item.status === "rejected" && item.reason?.name !== "AbortError").length;
    if (failed || missingSamples) {
      setProjectError(`Projet restauré. ${failed + missingSamples} sample(s) à réimporter.`);
    }
  }

  const createProject = (name) => run("Création impossible", async () => {
    if (typeof name !== "string" || !name.trim()) throw new Error("Saisis un nom de projet.");
    const saved = readProjects();
    const project = {
      id: Date.now(), name: name.trim(), createdAt: new Date().toISOString(),
      patterns: [{ id: 0, name: "Pattern 1", color: colorByIndex(0), grid: Array(16).fill(false) }],
      selectedPatternID: 0, width: 16, height: 8, numSteps: 16,
      instrumentList: Object.fromEntries(Array.from({ length: defaultCount }, (_, index) => {
        const name = `Canal ${index + 1}`;
        return [name, { name, sampleUrl: null, muted: false, slot: 0, grids: {} }];
      })),
    };
    while (saved.some(({ id }) => id === project.id)) project.id++;
    persist([...saved, project]);
    await restore(project);
    return true;
  });

  const save = (name) => run("Sauvegarde impossible", async () => {
    const isCopy = name !== undefined;
    if (isCopy && (typeof name !== "string" || !name.trim())) throw new Error("Saisis un nom de projet.");
    const content = await makePortable(snapshot());
    const saved = readProjects();
    const original = saved.find(({ id }) => id === currentProjectId);
    if (!isCopy && !original) throw new Error("Utilise Enregistrer sous pour nommer le projet.");
    const now = new Date().toISOString();
    let id = isCopy ? Date.now() : original.id;
    if (isCopy) while (saved.some((project) => project.id === id)) id++;
    const project = {
      ...(isCopy ? { id, name: name.trim(), createdAt: now } : original),
      ...content,
      lastSaved: now,
    };
    persist(isCopy ? [...saved, project] : saved.map((item) => item.id === id ? project : item));
    setCurrentProjectId(id);
    return true;
  });

  const loadProject = (id) => run("Chargement impossible", async () => {
    const saved = readProjects();
    const project = saved.find((item) => String(item.id) === String(id));
    if (!project) throw new Error("Projet introuvable.");
    await restore(project);
    setProjects(saved);
    return true;
  });

  const deleteProject = (id) => run("Suppression impossible", () => {
    persist(readProjects().filter((project) => String(project.id) !== String(id)));
    if (String(currentProjectId) === String(id)) setCurrentProjectId(null);
    return true;
  });

  const deleteAllProjects = () => run("Suppression impossible", () => {
    persist([]);
    setCurrentProjectId(null);
    return true;
  });

  const resetSampleForInstrument = (name) => {
    samples?.unloadSample(name);
    useDrumRackStore.getState().selectSample(name, null);
  };

  return {
    projects, currentProject: projects.find(({ id }) => id === currentProjectId),
    createProject, saveCurrentProject: () => save(), saveAsProject: save,
    loadProject, deleteProject, deleteAllProjects, resetSampleForInstrument,
    openComponents, setOpenComponents, projectError, projectBusy,
  };
}
