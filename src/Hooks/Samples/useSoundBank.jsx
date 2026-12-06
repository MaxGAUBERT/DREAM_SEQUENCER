import { useState, useEffect, useSyncExternalStore } from "react";
import * as Tone from "tone";

export const soundBank = {
  drumKits: {
    electronic: {
      name: "electronic Drum Kit",
      description: "Kit de sons électroniques",
      bpm: 120,
      sounds: {
        kick: {
          name: "Kick Drum",
          url: "/Audio/Drums/Progressive_Kick.wav",
          key: "C1",
          volume: 0.8,
          tags: ["drum", "low", "punch"],
        },
        snare: {
          name: "Snare Drum",
          url: "/Audio/Drums/VEC1_Snare_025.wav",
          key: "D1",
          volume: 0.7,
          tags: ["drum", "mid", "crack"],
        },
        hihat_closed: {
          name: "Closed Hi-Hat",
          url: "/Audio/Drums/VEC4_Closed_HH_018.wav",
          key: "F#1",
          volume: 0.6,
          tags: ["cymbal", "high", "tight"],
        },
        hihat_open: {
          name: "Open Hi-Hat",
          url: "/Audio/Drums/VEE_Open_Hihat_06.wav",
          key: "A#1",
          volume: 0.6,
          tags: ["cymbal", "high", "open"],
        },
        "basic clap": {
          name: "Clap",
          url: "/Audio/Drums/VEH3_Claps_011.wav",
          key: "D#1",
          volume: 0.6,
          tags: ["clap", "high"],
        },
        "future clap": {
          name: "Future Clap",
          url: "/Audio/Drums/KSHMR_Clap_Dirty_03.wav",
          key: "D#1",
          volume: 0.6,
          tags: ["clap", "modern"],
        },
        "Super Lead": {
          name: "Super Lead",
          url: "/Audio/Leads/Pattern_11_2.wav",
          key: "C1",
          volume: 0.8,
          tags: ["lead", "epic"],
        },
        "Future Shot": {
          name: "Future Shot",
          url: "/Audio/Leads/Future_Shot.wav",
          key: "C1",
          volume: 0.8,
          tags: ["lead", "punch"],
        },
        Impact: {
          name: "Impact",
          url: "/Audio/FX/VES2_FX_Impact_48.wav",
          key: "C1",
          volume: 0.8,
          tags: ["fx", "impact"],
        },
        "Short Impact": {
          name: "Short Impact",
          url: "/Audio/FX/VEH3_Fill_Ins_128BPM_030.wav",
          key: "C4",
          volume: 0.8,
          tags: ["fx", "impact"],
        },
        Xplode: {
          name: "Xplode",
          url: "/Audio/FX/Xplode.wav",
          key: "C4",
          volume: 0.8,
          tags: ["fx", "explosion"],
        },
      },
    },
  },
};

let projectSounds = {};
const projectSoundListeners = new Set();

export function getProjectSounds() {
  return projectSounds;
}

export function setProjectSounds(sounds) {
  projectSounds = Object.fromEntries(
    Object.entries(sounds ?? {})
      .filter(([, sound]) => typeof sound?.url === "string" && sound.url)
      .map(([id, { name, url, key, volume, tags, kitName }]) => [
        id,
        Object.fromEntries(Object.entries({ name, url, key, volume, tags, kitName })
          .filter(([, value]) => value !== undefined)),
      ])
  );
  for (const listener of projectSoundListeners) listener();
}

function subscribeToProjectSounds(listener) {
  projectSoundListeners.add(listener);
  return () => projectSoundListeners.delete(listener);
}

export const useSoundBank = (bank = soundBank) => {
  const [audioObjects, setAudioObjects] = useState({});
  const [loading, setLoading] = useState(true);
  const savedSounds = useSyncExternalStore(subscribeToProjectSounds, getProjectSounds);

  useEffect(() => {
    let active = true;
    const players = [];
    setLoading(true);
    setAudioObjects({});

    const loadSounds = async () => {
      try {
        if (Tone.context.state !== "running") await Tone.start();
        if (!active) return;

        const sources = new Map();
        for (const [kitKey, kit] of Object.entries(bank.drumKits)) {
          for (const [soundKey, sound] of Object.entries(kit.sounds)) {
            sources.set(`${kitKey}_${soundKey}`, { ...sound, kitName: kit.name });
          }
        }
        for (const [id, sound] of Object.entries(savedSounds)) {
          sources.set(id, { ...sources.get(id), ...sound });
        }

        const sounds = Object.create(null);
        let pending = sources.size;

        function complete() {
          pending--;
          if (active && pending === 0) {
            setAudioObjects({ ...sounds });
            setLoading(false);
          }
        }

        for (const [id, source] of sources) {
          const sound = { ...source, loaded: false, play: () => {}, stop: () => {} };
          sounds[id] = sound;
          try {
            const player = new Tone.Player().toDestination();
            players.push(player);
            player.volume.value = Tone.gainToDb(source.volume ?? 1);
            sound.player = player;
            sound.play = () => {
              if (player.loaded) player.start();
            };
            sound.stop = () => {
              try {
                player.stop();
              } catch {}
            };
            player.load(source.url).then(() => {
              if (!active) return;
              sound.loaded = true;
              complete();
            }, (error) => {
              if (!active) return;
              console.error("Impossible de charger :", source.url, error);
              sound.error = true;
              complete();
            });
          } catch (error) {
            console.error(`Impossible de créer le lecteur (${id})`, error);
            sound.error = true;
            complete();
          }
        }

        setAudioObjects({ ...sounds });
        if (pending === 0) setLoading(false);
      } catch (error) {
        if (!active) return;
        console.error("Erreur dans useSoundBank :", error);
        setLoading(false);
      }
    };

    loadSounds();
    return () => {
      active = false;
      for (const player of players) player.dispose();
    };
  }, [bank, savedSounds]);

  // ---------------------------------------------------------
  // 🎵 API : lire un son
  // ---------------------------------------------------------
  const playSound = (kitKey, soundKey) => {
    const soundId = `${kitKey}_${soundKey}`;
    const sound = audioObjects[soundId];

    if (!sound) return console.warn("⚠️ Son introuvable :", soundId);
    if (!sound.loaded) return console.warn("⏳ Son pas encore chargé :", soundId);

    sound.play();
  };

  // ---------------------------------------------------------
  // ⛔ Stop all
  // ---------------------------------------------------------
  const stopAllSounds = () => {
    Object.values(audioObjects).forEach((s) => s.stop && s.stop());
  };

  return {
    audioObjects,
    loading,
    playSound,
    stopAllSounds,
    soundBank: bank,
  };
};
