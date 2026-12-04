import React, { useEffect, useMemo, useState } from "react";
import { MdDeleteOutline } from "react-icons/md";
import { IoClose } from "react-icons/io5";
import { usePlayContext } from "../../Contexts/PlayContext";
import { usePatternStore, colorByIndex } from "../../store/usePatternStore";
import { usePlaylistStore } from "../../store/usePlaylistStore";
import { usePlaylistAudio } from "../../Hooks/Playlist/usePlaylistAudio";

const Cell = React.memo(function Cell({ pattern, index, row, col, active, selected, placePattern }) {
  const name = pattern?.name?.trim() || (pattern ? "Pattern sans nom" : "");
  return (
    <button
      type="button"
      disabled={!selected}
      onClick={() => placePattern(index, selected.id)}
      aria-label={`Piste ${row + 1}, colonne ${col + 1}, ${name || "vide"}`}
      title={name || (selected ? `Placer ${selected.name}` : "Sélectionne un pattern")}
      className={`relative h-11 min-w-0 border-r border-b px-1.5 py-1 text-left
        border-b-slate-800 border-r-slate-800 hover:bg-white/10 focus-visible:z-10
         focus-visible:outline-cyan-300
        ${col % 4 === 0 ? "border-l border-l-slate-600" : ""}
        ${active ? "bg-cyan-400/15" : col % 8 < 4 ? "bg-slate-950/25" : ""}
        disabled:cursor-default`}
    >
      {pattern && (
        <span className={`block truncate rounded-md px-2 py-1.5 text-xs font-semibold text-white shadow-sm ${pattern.color}`}>
          {name}
        </span>
      )}
    </button>
  );
});

function DimensionControl({ label, value, onChange, onCommit }) {
  return (
    <label className="flex items-center gap-2 text-xs text-slate-300">
      {label}
      <input
        type="range" min={5} max={100} value={value}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        onPointerUp={onCommit} onPointerCancel={onCommit} onKeyUp={onCommit} onBlur={onCommit}
        className="w-16 accent-cyan-400"
      />
      <span className="w-6 text-right tabular-nums text-slate-100">{value}</span>
    </label>
  );
}

function Playlist({ onClose }) {
  const { isPlaying } = usePlayContext();
  const patterns = usePatternStore((state) => state.patterns);
  const selectedID = usePatternStore((state) => state.selectedPatternID);
  const patternById = useMemo(() => new Map(patterns.map((pattern, index) => [
    pattern.id, { ...pattern, color: pattern.color || colorByIndex(index) },
  ])), [patterns]);
  const selected = patternById.get(selectedID);

  const {
    cells, width, height, pendingWidth, pendingHeight, CELL_SIZE,
    setWidth, setHeight, commitResize, placePattern, clearCells,
  } = usePlaylistStore();
  const { activeColRef } = usePlaylistAudio();
  const [activeCol, setActiveCol] = useState(null);

  useEffect(() => {
    if (!isPlaying) {
      setActiveCol(null);
      return;
    }
    let frame;
    let previous;
    const update = () => {
      const col = activeColRef.current;
      if (col !== previous) {
        setActiveCol(col);
        previous = col;
      }
      frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [activeColRef, isPlaying]);

  const rowStyle = { gridTemplateColumns: `96px repeat(${width}, ${Math.max(76, CELL_SIZE)}px)` };
  const hasClips = cells.some((cell) => cell != null && cell !== 0);

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-950 text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700 bg-slate-900 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <h2 className="shrink-0 text-sm font-semibold">Playlist</h2>
          <span className={`truncate rounded px-2 py-1 text-xs ${selected?.color ?? "bg-slate-800 text-slate-300"}`}>
            {selected ? selected.name || "Pattern sans nom" : "Sélectionne un pattern"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={clearCells} disabled={!hasClips} title="Vider la grille" aria-label="Vider la grille"
            className="rounded-md p-1.5 text-slate-300 hover:bg-rose-950 hover:text-rose-200 disabled:opacity-40">
            <MdDeleteOutline size={18} />
          </button>
          <button type="button" onClick={onClose} title="Fermer la Playlist" aria-label="Fermer la Playlist"
            className="rounded-md p-1.5 text-slate-300 hover:bg-slate-700">
            <IoClose size={18} />
          </button>
        </div>
        <div className="flex w-full flex-wrap gap-x-5 gap-y-2">
          <DimensionControl label="Colonnes" value={pendingWidth} onChange={setWidth} onCommit={commitResize} />
          <DimensionControl label="Pistes" value={pendingHeight} onChange={setHeight} onCommit={commitResize} />
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-auto">
        <div className="w-max min-w-full">
          <div className="sticky top-0 z-30 grid bg-slate-900 text-center text-xs tabular-nums text-slate-300" style={rowStyle}>
            <span className="sticky left-0 z-10 border-b border-r border-slate-700 bg-slate-900 py-2">Pistes</span>
            {Array.from({ length: width }, (_, col) => (
              <span key={col} className={`border-b border-r border-slate-700 py-2
                ${col % 4 === 0 ? "border-l border-l-slate-500 font-semibold" : ""}
                ${activeCol === col ? "bg-cyan-300 font-bold text-slate-950" : ""}`}>
                {col + 1}
              </span>
            ))}
          </div>
          {Array.from({ length: height }, (_, row) => (
            <div key={row} className="grid odd:bg-slate-900 even:bg-slate-800/60" style={rowStyle}>
              <span className="sticky left-0 z-20 flex items-center border-b border-r border-slate-700 bg-slate-900 pl-3 text-xs">
                Piste {row + 1}
              </span>
              {Array.from({ length: width }, (_, col) => {
                const index = row * width + col;
                const cell = cells[index];
                const id = typeof cell === "number" ? cell - 1 : cell;
                return <Cell key={col} {...{ index, row, col, selected, placePattern }}
                  active={activeCol === col} pattern={patternById.get(id)} />;
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default React.memo(Playlist);
