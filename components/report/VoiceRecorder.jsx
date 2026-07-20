"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Mic, MicOff, Play, Pause, Trash2, CheckCircle } from "lucide-react";


/**
 * VoiceRecorder — records a voice note using the MediaRecorder API.
 * Passes the recorded Blob to onRecordingComplete({ blob, durationMs }).
 * Pass null to signal deletion.
 */
export function VoiceRecorder({ onRecordingComplete }) {
  const [phase, setPhase] = useState("idle"); // idle | recording | recorded
  const [durationMs, setDurationMs] = useState(0);
  const [waveValues, setWaveValues] = useState(Array(24).fill(4));
  const [isPlaying, setIsPlaying] = useState(false);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioBlobRef = useRef(null);
  const audioObjRef = useRef(null);
  const timerRef = useRef(null);
  const waveTimerRef = useRef(null);
  const startTimeRef = useRef(null);
  const analyserRef = useRef(null);
  const animFrameRef = useRef(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearInterval(timerRef.current);
      clearInterval(waveTimerRef.current);
      cancelAnimationFrame(animFrameRef.current);
      audioObjRef.current?.pause();
    };
  }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      // Set up analyser for real waveform
      const ctx = new AudioContext();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      analyserRef.current = analyser;

      const animate = () => {
        const data = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(data);
        const vals = Array.from({ length: 24 }, (_, i) => {
          const v = data[Math.floor((i / 24) * data.length)] / 255;
          return Math.max(4, v * 48);
        });
        setWaveValues(vals);
        animFrameRef.current = requestAnimationFrame(animate);
      };
      animate();

      recorder.ondataavailable = (e) => audioChunksRef.current.push(e.data);
      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        audioBlobRef.current = blob;
        audioObjRef.current = new Audio(URL.createObjectURL(blob));
        audioObjRef.current.onended = () => setIsPlaying(false);
        stream.getTracks().forEach((t) => t.stop());
        cancelAnimationFrame(animFrameRef.current);
        setWaveValues(Array(24).fill(4));
        setPhase("recorded");
        onRecordingComplete({ blob, durationMs: Date.now() - startTimeRef.current });
      };

      recorder.start();
      startTimeRef.current = Date.now();
      timerRef.current = setInterval(() => setDurationMs(Date.now() - startTimeRef.current), 100);
      setPhase("recording");
    } catch {
      alert("Microphone access denied. Please allow microphone access.");
    }
  };

  const stopRecording = () => {
    clearInterval(timerRef.current);
    mediaRecorderRef.current?.stop();
  };

  const deleteRecording = () => {
    audioObjRef.current?.pause();
    audioBlobRef.current = null;
    audioObjRef.current = null;
    setPhase("idle");
    setDurationMs(0);
    setIsPlaying(false);
    onRecordingComplete(null);
  };

  const togglePlayback = () => {
    if (!audioObjRef.current) return;
    if (isPlaying) {
      audioObjRef.current.pause();
      setIsPlaying(false);
    } else {
      audioObjRef.current.currentTime = 0;
      audioObjRef.current.play();
      setIsPlaying(true);
    }
  };

  const formatTime = (ms) => {
    const s = Math.floor(ms / 1000);
    const ds = Math.floor((ms % 1000) / 100);
    return `${s}.${ds}s`;
  };

  // ── IDLE STATE ────────────────────────────────────────────────────────────
  if (phase === "idle") {
    return (
      <motion.button
        id="voice-record-btn"
        onClick={startRecording}
        className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-medium transition-all"
        style={{
          background: "hsla(220,25%,18%,0.8)",
          border: "1px solid hsla(220,30%,50%,0.15)",
          color: "hsl(220,15%,65%)",
        }}
        whileHover={{ scale: 1.01, borderColor: "hsla(200,65%,48%,0.4)" }}
        whileTap={{ scale: 0.98 }}
      >
        <Mic className="w-4 h-4" style={{ color: "hsl(200,65%,55%)" }} />
        Record Voice Note
      </motion.button>
    );
  }

  // ── RECORDING STATE ───────────────────────────────────────────────────────
  if (phase === "recording") {
    return (
      <div
        className="rounded-xl p-4"
        style={{ background: "hsla(0,70%,30%,0.15)", border: "1px solid hsla(0,75%,52%,0.3)" }}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <motion.div
              className="w-2 h-2 rounded-full bg-red-500"
              animate={{ opacity: [1, 0.2, 1] }}
              transition={{ duration: 0.8, repeat: Infinity }}
            />
            <span className="text-sm font-medium" style={{ color: "hsl(0,75%,68%)" }}>
              Recording…
            </span>
          </div>
          <span className="text-xs font-mono" style={{ color: "hsl(0,60%,62%)" }}>
            {formatTime(durationMs)}
          </span>
        </div>

        {/* Live waveform */}
        <div className="flex items-center gap-[3px] h-10 mb-3">
          {waveValues.map((h, i) => (
            <div
              key={i}
              className="flex-1 rounded-full transition-all duration-75"
              style={{ height: `${h}px`, background: "hsl(0, 70%, 55%)", minHeight: "4px" }}
            />
          ))}
        </div>

        <button
          onClick={stopRecording}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium text-white mic-recording"
          style={{ background: "hsl(0,65%,45%)" }}
        >
          <MicOff className="w-4 h-4" />
          Stop Recording
        </button>
      </div>
    );
  }

  // ── RECORDED STATE ────────────────────────────────────────────────────────
  return (
    <motion.div
      className="rounded-xl p-4"
      style={{ background: "hsla(142,50%,25%,0.15)", border: "1px solid hsla(142,65%,42%,0.3)" }}
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <CheckCircle className="w-4 h-4" style={{ color: "hsl(142,65%,55%)" }} />
          <span className="text-sm font-medium" style={{ color: "hsl(142,65%,62%)" }}>
            Voice Note Recorded
          </span>
        </div>
        <span className="text-xs" style={{ color: "hsl(142,50%,50%)" }}>
          {formatTime(durationMs)}
        </span>
      </div>

      {/* Static waveform visualization */}
      <div className="flex items-center gap-[3px] h-8 mb-3">
        {Array.from({ length: 24 }, (_, i) => (
          <div
            key={i}
            className="flex-1 rounded-full"
            style={{
              height: `${Math.sin(i * 0.7) * 12 + Math.random() * 8 + 8}px`,
              background: "hsl(142, 55%, 40%)",
              minHeight: "4px",
            }}
          />
        ))}
      </div>

      <div className="flex gap-2">
        <button
          onClick={togglePlayback}
          className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium"
          style={{
            background: "hsla(142,50%,42%,0.15)",
            border: "1px solid hsla(142,65%,42%,0.25)",
            color: "hsl(142,65%,62%)",
          }}
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          {isPlaying ? "Pause" : "Play"}
        </button>
        <button
          onClick={deleteRecording}
          className="flex items-center justify-center w-10 h-10 rounded-lg"
          style={{
            background: "hsla(0,65%,50%,0.12)",
            border: "1px solid hsla(0,65%,50%,0.2)",
            color: "hsl(0,65%,62%)",
          }}
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
}
