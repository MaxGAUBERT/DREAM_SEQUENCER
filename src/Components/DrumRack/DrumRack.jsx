// components/DrumRack/DrumRack.jsx
import React, { useEffect, useState } from "react";
import { useSettings } from "../../Contexts/SettingsContexts";
import { useSampleContext } from "../../Contexts/ChannelProvider";
import { IoClose } from "react-icons/io5";
import { useGlobalColorContext } from "../../Contexts/GlobalColorContext";
import { useDrumRackStore } from "../../store/useDrumRackStore";
import { usePatternStore }  from "../../store/usePatternStore";
import { useDrumRackAudio } from "../../Hooks/DrumRack/useDrumRackAudio";
import { useEditHistory } from "../../Hooks/History/useEditHistory";
import InstrumentList from "./InstrumentList";
import DrumRackControls from "./DrumRackControls";
import InstrumentInput from "./InstrumentInput";
import MiniBrowser from "./MiniBrowser";
import ChannelModal from "../../UI/Modals/ChannelModal";

const DrumRack = ({ onOpenPianoRoll, onClose }) => {
  const { colorsComponent } = useGlobalColorContext();
  const sampleContext = useSampleContext();
  const defaultChannelCount = useSettings()?.settings.channels;
  const [sampleError, setSampleError] = useState("");

  // ── Stores ────────────────────────────────────────────────────────────────
  const selectedPatternID = usePatternStore((s) => s.selectedPatternID);
  const currentPattern    = usePatternStore((s) => s.patterns.find((p) => p.id === s.selectedPatternID));

  const numSteps         = useDrumRackStore((s) => s.numSteps);
  const instrumentList   = useDrumRackStore((s) => s.instrumentList);
  const channelModalOpen = useDrumRackStore((s) => s.channelModalOpen);
  const activeInstrument = useDrumRackStore((s) => s.activeInstrumentName);
  const showAddInput     = useDrumRackStore((s) => s.showAddInput);

  const {
    setNumSteps, clearPattern, addInstrument, deleteAllInstruments,
    selectSample, renameInstrument, openChannelModal, closeChannelModal,
    toggleAddInput, hideAddInput, resetInstruments,
  } = useDrumRackStore();

  const initializeDefaultChannels = useDrumRackStore((s) => s.initializeDefaultChannels);
  useEffect(() => {
    if (defaultChannelCount != null) initializeDefaultChannels(defaultChannelCount);
  }, [defaultChannelCount, initializeDefaultChannels]);

  // ── Audio découplé ────────────────────────────────────────────────────────
  useDrumRackAudio(selectedPatternID);

  const hasSelectedPattern = currentPattern != null;

  const recordEdit = useEditHistory();
  const resizeSteps = (count) => {
    const before = useDrumRackStore.getState().numSteps;
    setNumSteps(count);
    recordEdit("drumRack/resize", { numSteps: before },
      { numSteps: useDrumRackStore.getState().numSteps }, useDrumRackStore.setState);
  };

  const clearSteps = () => {
    const before = useDrumRackStore.getState().instrumentList;
    clearPattern(selectedPatternID);
    recordEdit("drumRack/clear", { instrumentList: before },
      { instrumentList: useDrumRackStore.getState().instrumentList }, useDrumRackStore.setState);
  };

  const handleOpenPianoRoll = (name) => {
    const rack = useDrumRackStore.getState();
    if (!Object.hasOwn(rack.instrumentList, name)) return;

    rack.setActiveInstrument(name);
    onOpenPianoRoll?.(name);
  };

  const openPianoRoll = typeof onOpenPianoRoll === "function"
    ? handleOpenPianoRoll
    : undefined;

  const handleSelectSample = async (name, url, displayName) => {
    setSampleError("");
    try {
      if (!sampleContext) throw new Error("ChannelProvider est absent");
      await sampleContext.loadSample(name, url);
      if (useDrumRackStore.getState().instrumentList[name]) {
        selectSample(name, url, displayName);
      } else {
        sampleContext.unloadSample(name);
      }
    } catch (error) {
      if (error?.name === "AbortError") return;
      console.error("Chargement du sample impossible", error);
      setSampleError(`Impossible de charger le sample « ${displayName || name} ».`);
    }
  };

  return (
    <div
      className="flex flex-col h-full min-h-0 min-w-0 overflow-hidden rounded-xl ring-1 ring-white/15 bg-gray-900"
      style={{ backgroundColor: colorsComponent.Background, color: colorsComponent.Text }}
    >
      {/* ── Top bar ─────────────────────────────────────────────────────────── */}
      <div className="sticky top-0 z-10 flex items-center justify-between bg-gray-800/80 backdrop-blur px-3 py-2">
        <span className="text-xs">
          Pattern : {currentPattern?.name} | Canaux : {Object.keys(instrumentList).length} | Steps : {numSteps}
        </span>
        <button
          className="px-2 py-1 rounded hover:bg-gray-700 transition-colors"
          onClick={onClose}
          title="Fermer le Drum Rack"
        >
          <IoClose size={15} />
        </button>
      </div>

      {/* ── Zone scrollable ──────────────────────────────────────────────────── */}
      <div className="flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden scrollbar-custom px-2 py-2">
        {sampleError && <p role="alert" className="mb-2 text-sm text-red-300">{sampleError}</p>}
        <InstrumentList
          instrumentList={instrumentList}
          selectedPatternID={hasSelectedPattern ? selectedPatternID : null}
          numSteps={numSteps}
          onOpenChannelModal={openChannelModal}
          onOpenPianoRoll={openPianoRoll}
          onSelectSample={handleSelectSample}
        />

        <div className="mt-3">
          <DrumRackControls
            numSteps={numSteps}
            onSetNumSteps={resizeSteps}
            onClear={hasSelectedPattern ? clearSteps : undefined}
            onReset={() => {
              for (const name of Object.keys(instrumentList)) sampleContext?.unloadSample(name);
              setSampleError("");
              resetInstruments(defaultChannelCount ?? 0);
            }}
            onDeleteAll={deleteAllInstruments}
            onAddToggle={toggleAddInput}
          />
        </div>

        <div className="mt-3">
          <MiniBrowser />
        </div>

        {showAddInput && (
          <div className="mt-3">
            <InstrumentInput
              onConfirm={addInstrument}
              onCancel={hideAddInput}
            />
          </div>
        )}
      </div>

      {/* ── Modal canal ─────────────────────────────────────────────────────── */}
      {channelModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center">
          <ChannelModal
            onClose={closeChannelModal}
            instrumentName={activeInstrument}
            onRename={(newName) => renameInstrument(activeInstrument, newName)}
            onSelectSample={handleSelectSample}
            onOpenPianoRoll={openPianoRoll}
          />
        </div>
      )}
    </div>
  );
};

export default React.memo(DrumRack);
