// components/PatternSelector/PatternSelector.jsx
// Orchestrateur : lit le store, délègue l'affichage à ses enfants.
// Plus de prop drilling vers AddPattern / DeleteAllPatterns.
import { useEffect, useState } from "react";
import { usePatternStore } from "../../store/usePatternStore";
import PatternButton from "./PatternButton";
import PatternContextMenu from "./PatternContextMenu";
import { useContextMenu } from "./useContextMenu";
import AddPatternButton from "./AddPatternButton";
import DeleteAllPatternsButton from "./DeleteAllPatternsButton";

const PatternSelector = ({ docked = false }) => {
  const patterns         = usePatternStore((s) => s.patterns);
  const selectedID       = usePatternStore((s) => s.selectedPatternID);
  const selectPattern    = usePatternStore((s) => s.selectPattern);
  const addPattern       = usePatternStore((s) => s.addPattern);
  const deleteAll        = usePatternStore((s) => s.deleteAllPatterns);
  const deletePattern    = usePatternStore((s) => s.deletePattern);
  const duplicatePattern = usePatternStore((s) => s.duplicatePattern);
  const renamePattern    = usePatternStore((s) => s.renamePattern);
  const resetName        = usePatternStore((s) => s.resetPatternName);
  const resetAll         = usePatternStore((s) => s.resetAll);

  const [renamingID, setRenamingID] = useState(null);

  useEffect(() => {
    if (!patterns.some((pattern) => pattern.id === selectedID)) {
      const nextID = patterns[0]?.id ?? null;
      if (selectedID !== nextID) selectPattern(nextID);
    }

    if (renamingID != null && !patterns.some((pattern) => pattern.id === renamingID)) {
      setRenamingID(null);
    }
  }, [patterns, selectedID, selectPattern, renamingID]);

  const { menu, openMenu, closeMenu } = useContextMenu();

  const handleAction = (action) => {
    const id = menu.targetId;
    closeMenu();
    if (!patterns.some((pattern) => pattern.id === id)) return;

    switch (action) {
      case "rename":    setRenamingID(id);    break;
      case "duplicate": duplicatePattern(id); break;
      case "delete":    deletePattern(id);    break;
      case "resetName": resetName(id);        break;
      case "resetAll":  resetAll();           break;
      default: break;
    }
  };

  return (
    <div className={`flex flex-col gap-1 p-2 border-2 overflow-auto scrollbar-custom ${docked ? "h-full min-h-0" : "absolute bottom-0 right-0 md:h-[93%]"}`}>
      {menu.visible && patterns.some((pattern) => pattern.id === menu.targetId) && (
        <PatternContextMenu
          x={menu.x}
          y={menu.y}
          onAction={handleAction}
        />
      )}

      {patterns.map((pattern) => (
        <PatternButton
          key={pattern.id}
          pattern={pattern}
          isSelected={selectedID === pattern.id}
          onSelect={() => selectPattern(pattern.id)}
          onContextMenu={(e) => openMenu(e, pattern.id)}
          onRename={(name) => renamePattern(pattern.id, name)}
          startRenaming={renamingID === pattern.id}
          onRenameDone={() => setRenamingID(null)}
        />
      ))}

      <AddPatternButton onAdd={addPattern} />
      <DeleteAllPatternsButton count={patterns.length} onDeleteAll={deleteAll} />
    </div>
  );
};

export default PatternSelector;
