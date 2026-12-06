import { parse, stringify } from "flatted";

export function readProjects() {
  const raw = localStorage.getItem("projects");
  if (!raw) return [];

  let projects;
  try {
    projects = parse(raw);
  } catch {
    // Certaines versions ont écrit du JSON ordinaire.
  }
  if (!Array.isArray(projects) || projects.some((project) => !project || typeof project !== "object")) {
    projects = JSON.parse(raw);
  }
  if (!Array.isArray(projects)) throw new Error("Format de projets invalide");
  return projects.filter((project) => project && typeof project === "object" && project.id != null);
}

export function dimension(value, fallback) {
  return Number.isInteger(value) ? Math.min(100, Math.max(5, value)) : fallback;
}

export async function makePortable(snapshot) {
  const copy = parse(stringify(snapshot, (key, value) => ["sampler", "player", "play", "stop"].includes(key) ? undefined : value));
  const visited = new WeakSet();
  const audio = new Map();

  async function visit(object) {
    if (!object || typeof object !== "object" || visited.has(object)) return;
    visited.add(object);
    for (const [key, value] of Object.entries(object)) {
      if (typeof value === "string" && value.startsWith("blob:")) {
        if (!audio.has(value)) {
          const response = await fetch(value);
          if (!response.ok) throw new Error("Un sample local est devenu inaccessible.");
          const blob = await response.blob();
          audio.set(value, await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(new Error("Impossible de lire un sample local."));
            reader.readAsDataURL(blob);
          }));
        }
        object[key] = audio.get(value);
      } else {
        await visit(value);
      }
    }
  }

  await visit(copy);
  return copy;
}

export function writeProjects(projects) {
  localStorage.setItem("projects", stringify(projects));
}
