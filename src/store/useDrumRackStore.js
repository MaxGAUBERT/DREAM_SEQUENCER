import { create } from "zustand";
import { immer } from "zustand/middleware/immer";

const DEFAULT_NUM_STEPS = 16;

const makeChannel = (name, sampleUrl = null) => ({
  name,
  sampleUrl,
  muted: false,
  slot: 0,
  grids: {}, 
});

function makeDefaultChannels(count) {
  return Object.fromEntries(Array.from({ length: count }, (_, index) => {
    const name = `Canal ${index + 1}`;
    return [name, makeChannel(name)];
  }));
}

export const useDrumRackStore = create(
  immer((set) => ({
    // ─── État ────────────────────────────────────────────────────────────────
    numSteps: DEFAULT_NUM_STEPS,
    instrumentList: {},       
    channelsInitialized: false,
    channelModalOpen: false,
    activeInstrumentName: "", 
    showAddInput: false,

    // ─── Steps ───────────────────────────────────────────────────────────────
    toggleStep: (instrumentName, patternID, stepIndex) =>
      set((state) => {
        const ch = state.instrumentList[instrumentName];
        if (!ch) return;

        if (!Array.isArray(ch.grids[patternID])) {
          ch.grids[patternID] = Array(state.numSteps).fill(false);
        }

        ch.grids[patternID][stepIndex] =
          !ch.grids[patternID][stepIndex];
      }),

    clearPattern: (patternID) =>
      set((state) => {
        Object.values(state.instrumentList).forEach((ch) => {
          if (ch.grids[patternID]) ch.grids[patternID].fill(false);
        });
      }),

    // ─── Canaux ──────────────────────────────────────────────────────────────
    addInstrument: (name) =>
      set((state) => {
        if (!name.trim() || state.instrumentList[name]) return;
        state.instrumentList[name] = makeChannel(name);
        state.showAddInput = false;
      }),

    deleteInstrument: (name) =>
      set((state) => {
        delete state.instrumentList[name];
      }),

    deleteAllInstruments: () =>
      set((state) => {
        state.channelsInitialized = true;
        state.instrumentList = {};
      }),

    initializeDefaultChannels: (count) =>
      set((state) => {
        if (state.channelsInitialized) return;
        state.channelsInitialized = true;
        if (Object.keys(state.instrumentList).length === 0) {
          state.instrumentList = makeDefaultChannels(count);
        }
      }),

    resetInstruments: (defaults = {}) =>
      set((state) => {
        state.channelsInitialized = true;
        state.instrumentList = typeof defaults === "number" ? makeDefaultChannels(defaults) : defaults;
        state.channelModalOpen = false;
        state.activeInstrumentName = "";
        state.showAddInput = false;
      }),

    muteInstrument: (name, muted) =>
      set((state) => {
        if (state.instrumentList[name]) state.instrumentList[name].muted = muted;
      }),

    setSlot: (name, slot) =>
      set((state) => {
        if (state.instrumentList[name]) state.instrumentList[name].slot = slot;
      }),

    selectSample: (name, url, displayName) =>
      set((state) => {
        const ch = state.instrumentList[name];
        if (ch) {
          ch.sampleUrl = url;
          if (displayName) ch.displayName = displayName;
        }
      }),

    renameInstrument: (oldName, newName) =>
      set((state) => {
        if (!newName.trim() || state.instrumentList[newName]) return;
        state.instrumentList[newName] = state.instrumentList[oldName];
        delete state.instrumentList[oldName];
      }),

    ensureGridForPattern: (patternID) =>
      set((state) => {
        const { numSteps, instrumentList } = state;
        Object.values(instrumentList).forEach((ch) => {
          if (!Array.isArray(ch.grids[patternID])) {
            ch.grids[patternID] = Array(numSteps).fill(false);
          }
        });
      }),

    // ─── UI ──────────────────────────────────────────────────────────────────
    setNumSteps: (n) => set({ numSteps: Math.max(8, Math.min(128, n)) }),
    openChannelModal: (name) => set({ channelModalOpen: true, activeInstrumentName: name }),
    closeChannelModal: () => set({ channelModalOpen: false }),
    setActiveInstrument: (name) => set({ activeInstrumentName: name }),
    toggleAddInput: () => set((state) => { state.showAddInput = !state.showAddInput; }),
    hideAddInput: () => set({ showAddInput: false }),

    // ─── Bulk (import/export sauvegarde) ────────────────────────────────────
    setInstrumentList: (list) => set({ instrumentList: list, channelsInitialized: true }),
  }))
);
