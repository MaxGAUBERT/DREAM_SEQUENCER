import React from "react";
import { useDrumRackStore } from "../../store/useDrumRackStore";
import InstrumentRow from "./InstrumentRow";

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
            onToggleStep={toggleStep}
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