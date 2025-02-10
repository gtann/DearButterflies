import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { Play, Pause, RotateCcw, Volume2, ChevronLeft, ChevronRight, Image as ImageIcon } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Meditation } from "@shared/schema";
import { useQuery } from "@tanstack/react-query";

interface MeditationPlayerProps {
  meditation: Meditation;
  onClose: () => void;
  onNext?: () => void;
  onPrevious?: () => void;
  onActivityChange: (status: 'start' | 'complete') => void;
}

export function MeditationPlayer({ meditation, onClose, onNext, onPrevious, onActivityChange }: MeditationPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [volume, setVolume] = useState(1);
  const [audioError, setAudioError] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [duration, setDuration] = useState(meditation.duration);
  const audioRef = useRef<HTMLAudioElement>(null);
  const { toast } = useToast();

  const { data: meditations } = useQuery<Meditation[]>({
    queryKey: ["/api/meditations"],
  });

  const currentIndex = meditations?.findIndex(m => m.id === meditation.id) ?? -1;
  const hasNext = currentIndex < (meditations?.length ?? 0) - 1;
  const hasPrevious = currentIndex > 0;

  // Reset state when meditation changes
  useEffect(() => {
    setIsPlaying(false);
    setProgress(0);
    setAudioError(false);
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.pause();
    }
  }, [meditation.id]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateProgress = () => {
      if (audio.duration) {
        setProgress((audio.currentTime / audio.duration) * 100);
      }
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setProgress(0);
      onActivityChange('complete');
      toast({
        title: "Session Complete",
        description: "Great job completing your meditation session!",
      });
    };

    const handleError = () => {
      setAudioError(true);
      setIsPlaying(false);
      toast({
        title: "Audio Unavailable",
        description: "The meditation audio is currently unavailable.",
        variant: "destructive",
      });
    };

    const handleLoadedMetadata = () => {
      setDuration(Math.floor(audio.duration));
    };

    audio.addEventListener("timeupdate", updateProgress);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);

    return () => {
      audio.removeEventListener("timeupdate", updateProgress);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
    };
  }, [meditation.id, toast, onActivityChange]);

  const togglePlay = () => {
    if (audioRef.current && !audioError) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        const playPromise = audioRef.current.play();
        if (playPromise !== undefined) {
          playPromise.catch((error) => {
            console.error("Playback failed:", error);
            setAudioError(true);
            toast({
              title: "Playback Error",
              description: "Unable to play the meditation audio.",
              variant: "destructive",
            });
          });
        }
        onActivityChange('start');
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleSeek = async (value: number[]) => {
    if (audioRef.current && !audioError && audioRef.current.duration) {
      const wasPlaying = isPlaying;
      if (wasPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      }

      const time = (value[0] / 100) * audioRef.current.duration;
      audioRef.current.currentTime = time;
      setProgress(value[0]);

      if (wasPlaying) {
        try {
          await audioRef.current.play();
          setIsPlaying(true);
        } catch (error) {
          console.error("Playback failed:", error);
          setAudioError(true);
          toast({
            title: "Playback Error",
            description: "Unable to resume playback after seeking.",
            variant: "destructive",
          });
        }
      }
    }
  };

  const handleVolume = (value: number[]) => {
    if (audioRef.current && !audioError) {
      audioRef.current.volume = value[0];
      setVolume(value[0]);
    }
  };

  const reset = () => {
    if (audioRef.current && !audioError) {
      audioRef.current.currentTime = 0;
      setProgress(0);
      setIsPlaying(false);
      audioRef.current.pause();
    }
  };

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        className="relative"
      >
        <Card className="ios-card">
          <CardHeader className="flex flex-row items-center justify-between pb-0">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={onClose} className="ios-button">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <CardTitle className="text-xl">{meditation.title}</CardTitle>
            </div>
            <div className="flex items-center gap-2">
              {hasPrevious && (
                <Button variant="ghost" size="icon" onClick={onPrevious} className="ios-button">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
              )}
              {hasNext && (
                <Button variant="ghost" size="icon" onClick={onNext} className="ios-button">
                  <ChevronRight className="h-4 w-4" />
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <audio
              ref={audioRef}
              src={meditation.audioUrl}
              preload="metadata"
              onError={() => setAudioError(true)}
            />

            {meditation.imageUrl && !imageError ? (
              <div className="relative aspect-[16/9] rounded-lg overflow-hidden mb-4 shadow-lg bg-white">
                <img
                  src={meditation.imageUrl}
                  alt={meditation.title}
                  className="object-contain w-full h-full transform hover:scale-105 transition-transform duration-500"
                  onError={() => setImageError(true)}
                />
              </div>
            ) : (
              <div className="relative aspect-video rounded-lg overflow-hidden mb-4 bg-secondary/30 flex items-center justify-center">
                <ImageIcon className="h-12 w-12 text-muted-foreground/50" />
              </div>
            )}

            <div className="flex justify-between items-center text-sm text-muted-foreground mb-2">
              <span>{formatDuration(audioRef.current?.currentTime || 0)}</span>
              <span>{formatDuration(duration)}</span>
            </div>

            <p className="text-sm font-light text-muted-foreground mb-6">
              {meditation.description}
            </p>

            <div className="space-y-4">
              <Slider
                value={[progress]}
                onValueChange={handleSeek}
                max={100}
                step={0.1}
                className="ios-slider"
                disabled={audioError}
              />

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={togglePlay}
                    className="ios-button"
                    disabled={audioError}
                  >
                    {isPlaying ? (
                      <Pause className="h-4 w-4" />
                    ) : (
                      <Play className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={reset}
                    className="ios-button"
                    disabled={audioError}
                  >
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                </div>

                <div className="flex items-center gap-2">
                  <Volume2 className="h-4 w-4" />
                  <Slider
                    value={[volume]}
                    onValueChange={handleVolume}
                    max={1}
                    step={0.1}
                    className="w-24 ios-slider"
                    disabled={audioError}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </AnimatePresence>
  );
}