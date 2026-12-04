import React from "react";

const STEP_SIZE = 24;

const StepGrid = ({ name, grid, onToggleStep, selectedPattern }) => (
  <div
    className="flex shrink-0 gap-1 p-2"
  >
    {grid.map((active, i) => (
      <button
        key={i}
        type="button"
        disabled={selectedPattern == null}
        onClick={() => onToggleStep(name, selectedPattern, i)}
        style={{ width: STEP_SIZE, height: STEP_SIZE }}
        className={`shrink-0 rounded transition-colors ${active ? "bg-green-500" : "bg-gray-700 hover:bg-gray-600"}`}
        aria-label={`Step ${i + 1} ${active ? "actif" : "inactif"}`}
        aria-pressed={active}
      />
    ))}
  </div>
);

export default React.memo(StepGrid);