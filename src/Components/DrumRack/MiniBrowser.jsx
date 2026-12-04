import React, { useState, useEffect, useRef, useCallback } from "react";

const MiniBrowser = () => {
  const [sounds, setSounds] = useState([]);
  const urlsRef = useRef(new Set());

  // Révocation au démontage uniquement
  useEffect(() => {
    const urls = urlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const handleFiles = useCallback((e) => {
    const files = Array.from(e.target.files ?? []).filter((f) =>
      f.type.startsWith("audio/") ||
      (!f.type && /\.(wav|mp3|ogg|opus|flac|aiff?|m4a|aac|webm)$/i.test(f.name))
    );

    const newSounds = files.map((file) => {
      const url = URL.createObjectURL(file);
      urlsRef.current.add(url);
      return { file, name: file.name, url };
    });

    setSounds((prev) => [...prev, ...newSounds]);
    e.target.value = "";
  }, []);

  const handleRemove = useCallback((url) => {
    urlsRef.current.delete(url);
    URL.revokeObjectURL(url);
    setSounds((prev) => prev.filter((s) => s.url !== url));
  }, []);

  const handleDragStart = useCallback((e, sound) => {
    e.dataTransfer.items.add(sound.file);
    e.dataTransfer.setData("audio/name", sound.name);
  }, []);

  return (
    <div className="w-full p-2 flex flex-col gap-2">
      <span className="text-sm font-bold text-gray-300">Sound Browser</span>

      <input
        type="file"
        accept="audio/*"
        multiple
        onChange={handleFiles}
        className="w-full px-3 py-1 text-sm border border-gray-600 rounded bg-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
      />

      <label className="text-xs text-gray-400">
        Importer un dossier
        <input
          type="file"
          webkitdirectory=""
          multiple
          onChange={handleFiles}
          className="block w-full"
        />
      </label>

      {sounds.length === 0 && (
        <p className="text-xs text-gray-500 italic">
          Importez des samples puis glissez-les sur un canal.
        </p>
      )}

      <div className="flex flex-wrap gap-2 bg-gray-800 p-2 rounded">
        {sounds.map((sound) => (
          <div
            key={sound.url}
            draggable
            onDragStart={(e) => handleDragStart(e, sound)}
            className="relative p-2 bg-gray-700 rounded hover:bg-gray-600 cursor-move group"
            title="Glisser sur un canal"
          >
            <button
              onClick={() => handleRemove(sound.url)}
              className="absolute top-1 right-1 text-gray-400 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity text-xs"
              title="Retirer"
            >
              ✕
            </button>
            <p className="text-xs truncate">{sound.name}</p>
            <audio src={sound.url} controls className="mt-1" style={{ width: 160, height: 28 }} />
          </div>
        ))}
      </div>
    </div>
  );
};

export default React.memo(MiniBrowser);