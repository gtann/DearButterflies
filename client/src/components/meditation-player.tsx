import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { Play, Pause, X, RotateCcw, Volume2, ChevronLeft, ChevronRight } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Meditation } from "@shared/schema";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface MeditationPlayerProps {
  meditation: Meditation;
  onClose: () => void;
  onNext?: () => void;
  onPrevious?: () => void;
}

export function MeditationPlayer({ meditation, onClose, onNext, onPrevious }: MeditationPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [volume, setVolume] = useState(1);
  const audioRef = useRef<HTMLAudioElement>(null);
  const { toast } = useToast();

  const { data: meditations } = useQuery<Meditation[]>({
    queryKey: ["/api/meditations"],
  });

  const currentIndex = meditations?.findIndex(m => m.id === meditation.id) ?? -1;
  const hasNext = currentIndex < (meditations?.length ?? 0) - 1;
  const hasPrevious = currentIndex > 0;

  const trackProgress = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/activity", { meditationId: meditation.id });
    },
  });

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateProgress = () => {
      setProgress((audio.currentTime / audio.duration) * 100);
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setProgress(0);
      trackProgress.mutate();
      toast({
        title: "Session Complete",
        description: "Great job completing your meditation session!",
      });
    };

    audio.addEventListener("timeupdate", updateProgress);
    audio.addEventListener("ended", handleEnded);

    return () => {
      audio.removeEventListener("timeupdate", updateProgress);
      audio.removeEventListener("ended", handleEnded);
    };
  }, [meditation.id, toast, trackProgress]);

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleSeek = (value: number[]) => {
    if (audioRef.current) {
      const time = (value[0] / 100) * audioRef.current.duration;
      audioRef.current.currentTime = time;
      setProgress(value[0]);
    }
  };

  const handleVolume = (value: number[]) => {
    if (audioRef.current) {
      audioRef.current.volume = value[0];
      setVolume(value[0]);
    }
  };

  const reset = () => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      setProgress(0);
      setIsPlaying(false);
    }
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
            <audio ref={audioRef} src={meditation.audioUrl} />

            {meditation.imageUrl && (
              <div className="relative aspect-video rounded-lg overflow-hidden mb-4">
                <img
                  src={meditation.imageUrl}
                  alt={meditation.title}
                  className="object-cover w-full h-full"
                />
              </div>
            )}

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
              />

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={togglePlay}
                    className="ios-button"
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