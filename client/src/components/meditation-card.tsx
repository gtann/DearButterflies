import type { Meditation } from "@shared/schema";
import { useState } from "react";

interface MeditationCardProps {
  meditation: Meditation;
  onSelect: () => void;
}

function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s > 0 ? `${m}m ${s}s` : `${m} min`;
}

export function MeditationCard({ meditation, onSelect }: MeditationCardProps) {
  const [imageError, setImageError] = useState(false);

  return (
    <button
      onClick={onSelect}
      className="group relative w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-2xl overflow-hidden"
    >
      {/* Card with image */}
      <div className="aspect-[3/4] w-full overflow-hidden rounded-2xl bg-card relative">
        {meditation.imageUrl && !imageError ? (
          <img
            src={meditation.imageUrl}
            alt={meditation.title}
            onError={() => setImageError(true)}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full bg-secondary flex items-center justify-center">
            <span className="text-muted-foreground text-3xl">◎</span>
          </div>
        )}

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

        {/* Bottom info */}
        <div className="absolute bottom-0 inset-x-0 p-4">
          <h3
            className="text-white text-sm font-normal leading-snug mb-1"
            style={{ fontFamily: "'Libre Baskerville', serif" }}
          >
            {meditation.title}
          </h3>
          <p className="text-white/50 text-xs">{formatDuration(meditation.duration)}</p>
        </div>

        {/* Play indicator on hover */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <div className="w-12 h-12 rounded-full bg-white/15 backdrop-blur-sm flex items-center justify-center border border-white/20">
            <svg className="w-5 h-5 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
        </div>
      </div>
    </button>
  );
}
