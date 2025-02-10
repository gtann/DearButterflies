import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { Meditation } from "@shared/schema";
import { MeditationCard } from "@/components/meditation-card";
import { useState } from "react";
import { MeditationPlayer } from "@/components/meditation-player";
import { LogOut } from "lucide-react";

export default function HomePage() {
  const { logoutMutation } = useAuth();
  const [selectedMeditation, setSelectedMeditation] = useState<Meditation | null>(null);
  const [currentMeditationIndex, setCurrentMeditationIndex] = useState<number | null>(null);

  const { data: meditations, isLoading } = useQuery<Meditation[]>({
    queryKey: ["/api/meditations"],
  });

  const categories = meditations
    ? Array.from(new Set(meditations.map((m) => m.category)))
    : [];

  const handleNext = () => {
    if (meditations && currentMeditationIndex !== null) {
      const nextIndex = (currentMeditationIndex + 1) % meditations.length;
      setSelectedMeditation(meditations[nextIndex]);
      setCurrentMeditationIndex(nextIndex);
    }
  };

  const handlePrevious = () => {
    if (meditations && currentMeditationIndex !== null) {
      const previousIndex = (currentMeditationIndex -1 + meditations.length) % meditations.length;
      setSelectedMeditation(meditations[previousIndex]);
      setCurrentMeditationIndex(previousIndex);
    }
  };


  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 backdrop-blur-lg bg-background/80 border-b border-secondary/20 z-50">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-normal text-foreground">Dear Butterflies</h1>
          <Button
            variant="ghost"
            onClick={() => logoutMutation.mutate()}
            className="ios-button"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {selectedMeditation ? (
          <div className="max-w-2xl mx-auto">
            <MeditationPlayer
              meditation={selectedMeditation}
              onClose={() => setSelectedMeditation(null)}
              onNext={handleNext}
              onPrevious={handlePrevious}
            />
          </div>
        ) : (
          <div className="space-y-12">
            {categories.map((category) => (
              <section key={category} className="space-y-6">
                <h2 className="text-2xl font-normal text-foreground/90 px-2">
                  {category}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {meditations
                    ?.filter((m) => m.category === category)
                    .map((meditation, index) => (
                      <MeditationCard
                        key={meditation.id}
                        meditation={meditation}
                        onSelect={() => {
                          setSelectedMeditation(meditation);
                          setCurrentMeditationIndex(index);
                        }}
                      />
                    ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}