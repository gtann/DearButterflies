import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { Meditation } from "@shared/schema";
import { MeditationCard } from "@/components/meditation-card";
import { useState } from "react";
import { MeditationPlayer } from "@/components/meditation-player";

export default function HomePage() {
  const { logoutMutation } = useAuth();
  const [selectedMeditation, setSelectedMeditation] = useState<Meditation | null>(null);

  const { data: meditations, isLoading } = useQuery<Meditation[]>({
    queryKey: ["/api/meditations"],
  });

  const categories = meditations
    ? [...new Set(meditations.map((m) => m.category))]
    : [];

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">Mindful Meditation</h1>
          <Button variant="outline" onClick={() => logoutMutation.mutate()}>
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
            />
          </div>
        ) : (
          <div className="space-y-8">
            {categories.map((category) => (
              <section key={category}>
                <h2 className="text-xl font-semibold mb-4">{category}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {meditations
                    ?.filter((m) => m.category === category)
                    .map((meditation) => (
                      <MeditationCard
                        key={meditation.id}
                        meditation={meditation}
                        onSelect={() => setSelectedMeditation(meditation)}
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
