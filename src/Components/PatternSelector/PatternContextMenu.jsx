import React, { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";

const MENU_ITEMS = [
  { action: "rename",    label: "Rename",       danger: false },
  { action: "duplicate", label: "Duplicate",    danger: false },
  { action: "resetName", label: "Reset name",   danger: false },
  { action: "delete",    label: "Remove",          danger: true  },
  { action: "resetAll",  label: "Reset all",    danger: false },
];

const PatternContextMenu = ({ x, y, onAction }) => {
  const menuRef = useRef(null);

  useLayoutEffect(() => {
    const el = menuRef.current;
    const reposition = () => {
      const { width, height } = el.getBoundingClientRect();
      el.style.left = `${Math.max(0, Math.min(x, window.innerWidth - width))}px`;
      el.style.top = `${Math.max(0, Math.min(y, window.innerHeight - height))}px`;
    };
    reposition();
    window.addEventListener("resize", reposition);
    return () => window.removeEventListener("resize", reposition);
  }, [x, y]);

  return createPortal(
    <div
      ref={menuRef}
      className="fixed w-max min-w-[min(180px,100vw)] max-w-[100vw]  bg-gray-900 border border-gray-700 rounded-xl shadow-xl overflow-auto text-white text-sm"
      style={{ top: y, left: x }}
      onClick={(e) => e.stopPropagation()}
    >
      {MENU_ITEMS.map(({ action, label, danger }) => (
        <button
          key={action}
          type="button"
          onClick={() => onAction(action)}
          className={`w-full flex justify-between items-center px-3 py-2 hover:bg-gray-700 transition-colors text-left
            ${danger ? "text-red-400" : ""}`}
        >
          <span>{label}</span>
        </button>
      ))}
    </div>,
    document.body
  );
};

export default React.memo(PatternContextMenu);
