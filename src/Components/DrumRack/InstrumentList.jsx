import React from "react";
import { useDrumRackStore } from "../../store/useDrumRackStore";
import InstrumentRow from "./InstrumentRow";
import { useEditHistory } from "../../Hooks/History/useEditHistory";

const InstrumentList = ({
  instrumentList,
  selectedPatternID,
  numSteps,
  onOpenChannelModal,
  onOpenPianoRoll,
  onSelectSample,
}) => {
  const toggleStep = useDrumRackStore((s) => s.toggleStep);
  const muteInstrument = useDrumRackStore((s) => s.muteInstrument);
  const setSlot = useDrumRackStore((s) => s.setSlot);
  const deleteInstrument = useDrumRackStore((s) => s.deleteInstrument);

  const recordEdit = useEditHistory();
  const toggleWithHistory = (name, patternID, index) => {
    const read = () => useDrumRackStore.getState().instrumentList[name]?.grids?.[patternID];
    const before = read();
    toggleStep(name, patternID, index);
    recordEdit("drumRack/toggleStep", { grid: before }, { grid: read() }, ({ grid }) => {
      useDrumRackStore.setState(({ instrumentList }) => {
        const channel = instrumentList[name];
        if (!channel) return {};
        const grids = { ...channel.grids };
        if (grid === undefined) delete grids[patternID];
        else grids[patternID] = grid;
        return { instrumentList: { ...instrumentList, [name]: { ...channel, grids } } };
      });
    });
  };

  return (
    <div className="overflow-x-auto">
      <div className="flex w-max min-w-full flex-col">
        {Object.entries(instrumentList).map(([name, data]) => (
          <InstrumentRow
            key={name}
            name={name}
            data={data}
            selectedPatternID={selectedPatternID}
            numSteps={numSteps}
            onToggleStep={toggleWithHistory}
            onMute={muteInstrument}
            onSlot={setSlot}
            onDelete={deleteInstrument}
            onSelectSample={onSelectSample}
            onOpenModal={onOpenChannelModal}
            onOpenPianoRoll={onOpenPianoRoll}
          />
        ))}
      </div>
    </div>
  );
};

export default React.memo(InstrumentList);
