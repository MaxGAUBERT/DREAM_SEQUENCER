import { useCallback, useEffect, useRef, useState } from "react";
import { usePlayContext } from "../Contexts/PlayContext";
import { FaRegCirclePlay } from "react-icons/fa6";
import { FaRegStopCircle } from "react-icons/fa";
import { PiMetronomeBold } from "react-icons/pi";
import * as Tone from "tone";
import Timer from "./Timer";
import { useGlobalColorContext } from "../Contexts/GlobalColorContext";


const TransportBar = () => {
    const {
        bpm, setBpm, metronome, metronomeSampler, setMetronome,
        isPlaying, setIsPlaying, playMode, setPlayMode,
    } = usePlayContext();
    const { colorsComponent } = useGlobalColorContext();
    const pendingStart = useRef(null);
    const [playbackError, setPlaybackError] = useState("");

    const stopPlayback = useCallback(() => {
        pendingStart.current = null;
        Tone.Transport.stop();
        Tone.Transport.position = 0;
        setIsPlaying(false);
    }, [setIsPlaying]);

    const startPlayback = useCallback(async () => {
        if (isPlaying || pendingStart.current) return;
        const request = {};
        pendingStart.current = request;
        setPlaybackError("");
        try {
            await Tone.start();
            if (pendingStart.current === request) setIsPlaying(true);
        } catch (error) {
            if (pendingStart.current === request) {
                console.error("Démarrage audio impossible", error);
                setPlaybackError("Impossible de démarrer la lecture audio.");
            }
        } finally {
            if (pendingStart.current === request) pendingStart.current = null;
        }
    }, [isPlaying, setIsPlaying]);

    useEffect(() => () => { pendingStart.current = null; }, []);

    useEffect(() => {
        if (isPlaying && Tone.Transport.state !== "started") Tone.Transport.start();
    }, [isPlaying]);

    useEffect(() => {
        if (!isPlaying || !metronome || !metronomeSampler?.loaded) return;

        const metroLoop = new Tone.Loop((time) => {
            metronomeSampler.triggerAttackRelease("C4", "8n", time);
        }, "4n").start(0);
        return () => metroLoop.dispose();
    }, [isPlaying, metronome, metronomeSampler]);

    const toggleMode = useCallback(() => {
        if (isPlaying || pendingStart.current) stopPlayback();
        setPlayMode(playMode === "Song" ? "Pattern" : "Song");
    }, [isPlaying, playMode, setPlayMode, stopPlayback]);

    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.defaultPrevented || event.repeat ||
                event.target?.closest?.("input, textarea, select, [contenteditable]")) return;

            if (event.ctrlKey && event.code === "KeyP") {
                event.preventDefault();
                if (isPlaying || pendingStart.current) stopPlayback();
                else void startPlayback();
            } else if (event.ctrlKey && event.code === "Space") {
                event.preventDefault();
                toggleMode();
            } else if (!event.ctrlKey && !event.metaKey && !event.altKey && event.code === "KeyM") {
                event.preventDefault();
                setMetronome(!metronome);
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isPlaying, metronome, setMetronome, startPlayback, stopPlayback, toggleMode]);

    return (
        <div className="flex flex-row absolute top-2 right-1/3">
            <div className="flex flex-row gap-1">
                <div className="px-2 py-1 border-gray-500 border-2 text-sm italic"> <Timer isPlaying={isPlaying}/></div>
                <div className="flex flex-row items-center border-1 border-gray-500 rounded">
                    <button
                        type="button"
                        onClick={toggleMode}
                        className={`px-2 py-1 rounded ${playMode === "Song" ? "bg-red-600" : "bg-green-500 hover:bg-gray-600"}`}
                        title="Changer de mode [Ctrl + Espace]"
                    >
                        {playMode}
                    </button>
                </div>
                <button 
                    type="button"
                    onClick={startPlayback}
                    disabled={isPlaying}
                    className="rounded hover:bg-green-600"
                    style={{ backgroundColor: colorsComponent.TransportButtons, color: colorsComponent.TextIO, borderColor: colorsComponent.Border }}
                    title="Lire [Ctrl + P]" aria-label="Lire"
                >
                    <FaRegCirclePlay size={20} />
                </button>
                <button 
                    className="rounded hover:bg-red-600"
                    style={{ backgroundColor: colorsComponent.TransportButtons, color: colorsComponent.TextIO, borderColor: colorsComponent.Border }}
                    type="button"
                    title="Arrêter" aria-label="Arrêter"
                    onClick={stopPlayback}
                >
                    <FaRegStopCircle size={20} />
                </button>
                <input
                    type="number"
                    min="100"
                    max="200"
                    step="10"
                    value={bpm}
                    onChange={(e) => {
                        if (Number.isFinite(e.target.valueAsNumber)) setBpm(e.target.valueAsNumber);
                    }}
                    className=" text-white rounded"
                    style={{ backgroundColor: colorsComponent.TransportButtons, color: colorsComponent.TextIO, borderColor: colorsComponent.Border }}
                    title="Adjust BPM"
                />
                <button 
                    className="bg-gray-500 text-white rounded"
                    type="button"
                    title="Métronome"
                    aria-label="Métronome"
                    aria-pressed={metronome}
                    style={{ backgroundColor: metronome ? "blue" : "gray" }}
                    onClick={() => setMetronome(!metronome)}
                >
                    <PiMetronomeBold size={20} />
                </button>
            </div>
            {playbackError && <p role="alert" className="absolute top-full mt-2 text-red-300">{playbackError}</p>}
        </div>
    );
};

export default TransportBar;
