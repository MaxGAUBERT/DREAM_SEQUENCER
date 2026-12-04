import { createContext, useContext, useState, useEffect } from "react";

const SettingsContext = createContext(null);

export const MAX_DEFAULT_CHANNELS = 128;

export function normalizeChannelCount(value) {
  const count = Number(value);
  return Number.isFinite(count)
    ? Math.max(0, Math.min(MAX_DEFAULT_CHANNELS, Math.trunc(count)))
    : 0;
}

const defaults = {
  darkMode: false,
  autoSave: true,
  historyEnabled: true,
  bpm: 130,
  sampleRate: 44100,
  bufferSize: 256,
  channels: 0,
};

export function SettingsProvider({ children }) {
  
  // Charger les settings depuis localStorage ou utiliser les valeurs par défaut
  const [settings, setSettings] = useState(() => {
    if (typeof window === "undefined") return defaults;

    try {
      const saved = JSON.parse(window.localStorage.getItem("settings"));
      return { ...defaults, ...saved, channels: normalizeChannelCount(saved?.channels) };
    } catch {
      return defaults;
    }
  });

  // Sauvegarde automatique à chaque changement
  useEffect(() => {
    window.localStorage.setItem("settings", JSON.stringify(settings));
  }, [settings]);

  // Fonction générique d’update
  const updateSetting = (key, value) => {
    setSettings(prev => ({
      ...prev,
      [key]: key === "channels" ? normalizeChannelCount(value) : value,
    }));
  };

  return (
    <SettingsContext.Provider value={{ settings, updateSetting }}>
      {children}
    </SettingsContext.Provider>
  );
}

export const useSettings = () => useContext(SettingsContext);
