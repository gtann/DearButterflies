import type { Meditation } from "@shared/schema";
import { useState, useRef, useEffect, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";

interface MeditationPlayerProps {
  meditation: Meditation;
  meditations: Meditation[];
  onClose: () => void;
  onNavigate: (meditation: Meditation) => void;
  onActivityChange: (status: "start" | "complete") => void;
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function MeditationPlayer({
  meditation,
  meditations,
  onClose,
  onNavigate,
  onActivityChange,
}: MeditationPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(meditation.duration);
  const [audioError, setAudioError] = useState(false);
  const [imageError, setImageError] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const { toast } = useToast();

  const currentIndex = meditations.findIndex((m) => m.id === meditation.id);
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < meditations.length - 1;

  // Reset on meditation change
  useEffect(() => {
    setIsPlaying(false);
    setProgress(0);
    setCurrentTime(0);
    setAudioError(false);
    setImageError(false);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, [meditation.id]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => {
      if (audio.duration) {
        setProgress((audio.currentTime / audio.duration) * 100);
        setCurrentTime(audio.currentTime);
      }
    };
    const onLoadedMetadata = () => setDuration(Math.floor(audio.duration));
    const onEnded = () => {
      setIsPlaying(false);
      setProgress(0);
      onActivityChange("complete");
      toast({ title: "Session complete", description: "Well done." });
    };
    const onError = () => {
      setAudioError(true);
      setIsPlaying(false);
      toast({
        title: "Audio unavailable",
        description: "This session's audio could not be loaded.",
        variant: "destructive",
      });
    };

    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);
    return () => {
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
    };
  }, [meditation.id, onActivityChange, toast]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || audioError) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          onActivityChange("start");
        })
        .catch(() => {
          setAudioError(true);
          toast({
            title: "Playback error",
            description: "Unable to play audio.",
            variant: "destructive",
          });
        });
    }
  }, [isPlaying, audioError, onActivityChange, toast]);

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio || audioError || !audio.duration) return;
    const val = parseFloat(e.target.value);
    const time = (val / 100) * audio.duration;
    audio.currentTime = time;
    setProgress(val);
    setCurrentTime(time);
  };

  // Keyboard: space = play/pause, esc = close, left/right = seek
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === " ") { e.preventDefault(); togglePlay(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, togglePlay]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col">
      {/* Blurred background image */}
      <div className="absolute inset-0 overflow-hidden">
        {meditation.imageUrl && !imageError ? (
          <img
            src={meditation.imageUrl}
            alt=""
            className="player-bg-blur w-full h-full object-cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="w-full h-full bg-background" />
        )}
        {/* Dark overlay */}
        <div className="absolute inset-0 bg-black/60" />
      </div>

      {/* Hidden audio element */}
      <audio ref={audioRef} src={meditation.audioUrl} preload="metadata" />

      {/* Top bar */}
      <div className="relative z-10 flex items-center justify-between px-6 pt-14 pb-4">
        <button
          onClick={onClose}
          className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center text-white/80 hover:text-white hover:bg-white/20 transition-all"
          aria-label="Close"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 12H5M12 5l-7 7 7 7" />
          </svg>
        </button>

        <p className="text-white/60 text-xs uppercase tracking-[0.18em]">
          {meditation.category}
        </p>

        <div className="w-10" />
      </div>

      {/* Artwork */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-10">
        <div className="w-full max-w-xs aspect-square rounded-3xl overflow-hidden shadow-2xl">
          {meditation.imageUrl && !imageError ? (
            <img
              src={meditation.imageUrl}
              alt={meditation.title}
              onError={() => setImageError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-card flex items-center justify-center">
              <span className="text-muted-foreground text-5xl">◎</span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom sheet */}
      <div className="relative z-10 glass rounded-t-3xl px-8 pt-8 pb-12">
        {/* Title & description */}
        <div className="mb-6">
          <h2 className="text-2xl text-white mb-1">{meditation.title}</h2>
          <p className="text-white/50 text-sm leading-relaxed line-clamp-2">
            {meditation.description}
          </p>
        </div>

        {/* Progress bar */}
        <div className="mb-5">
          <input
            type="range"
            min={0}
            max={100}
            step={0.1}
            value={progress}
            onChange={handleSeek}
            disabled={audioError}
            className="w-full h-1 rounded-full appearance-none cursor-pointer disabled:cursor-not-allowed"
            style={{
              background: `linear-gradient(to right, hsl(345 38% 65%) ${progress}%, rgba(255,255,255,0.2) ${progress}%)`,
            }}
          />
          <div className="flex justify-between mt-2">
            <span className="text-white/40 text-xs">{formatTime(currentTime)}</span>
            <span className="text-white/40 text-xs">{formatTime(duration)}</span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-10">
          {/* Previous */}
          <button
            onClick={() => hasPrev && onNavigate(meditations[currentIndex - 1])}
            disabled={!hasPrev}
            className="text-white/50 disabled:opacity-20 hover:text-white transition-colors"
            aria-label="Previous"
          >
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6 6h2v12H6zm3.5 6 8.5 6V6z" />
            </svg>
          </button>

          {/* Play / Pause */}
          <button
            onClick={togglePlay}
            disabled={audioError}
            className="w-16 h-16 rounded-full bg-primary flex items-center justify-center text-primary-foreground shadow-lg hover:bg-primary/90 transition-all active:scale-95 disabled:opacity-40"
            aria-label={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? (
              <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
              </svg>
            ) : (
              <svg className="w-7 h-7 ml-1" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            )}
          </button>

          {/* Next */}
          <button
            onClick={() => hasNext && onNavigate(meditations[currentIndex + 1])}
            disabled={!hasNext}
            className="text-white/50 disabled:opacity-20 hover:text-white transition-colors"
            aria-label="Next"
          >
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6 18l8.5-6L6 6v12zm2.5-6 5.5 3.9V8.1L8.5 12zM16 6h2v12h-2z" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
