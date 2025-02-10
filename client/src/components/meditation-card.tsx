import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Clock, Play } from "lucide-react";
import { motion } from "framer-motion";
import type { Meditation } from "@shared/schema";

interface MeditationCardProps {
  meditation: Meditation;
  onSelect: () => void;
}

export function MeditationCard({ meditation, onSelect }: MeditationCardProps) {
  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes} min ${remainingSeconds} sec`;
  };

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      transition={{ type: "spring", stiffness: 300 }}
    >
      <Card className="ios-card overflow-hidden">
        <CardHeader className="bg-secondary/50 backdrop-blur">
          <CardTitle className="text-xl">{meditation.title}</CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <p className="text-sm font-light text-muted-foreground mb-4">
            {meditation.description}
          </p>
          <div className="flex items-center justify-between">
            <div className="flex items-center text-sm text-muted-foreground font-light">
              <Clock className="w-4 h-4 mr-1" />
              {formatDuration(meditation.duration)}
            </div>
            <Button onClick={onSelect} size="sm" className="ios-button">
              <Play className="w-4 h-4 mr-2" />
              Start
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}