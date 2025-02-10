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
  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      transition={{ type: "spring", stiffness: 300 }}
    >
      <Card className="overflow-hidden">
        <CardHeader className="bg-primary/5">
          <CardTitle>{meditation.title}</CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <p className="text-sm text-muted-foreground mb-4">
            {meditation.description}
          </p>
          <div className="flex items-center justify-between">
            <div className="flex items-center text-sm text-muted-foreground">
              <Clock className="w-4 h-4 mr-1" />
              {Math.floor(meditation.duration / 60)} minutes
            </div>
            <Button onClick={onSelect} size="sm">
              <Play className="w-4 h-4 mr-2" />
              Start
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
