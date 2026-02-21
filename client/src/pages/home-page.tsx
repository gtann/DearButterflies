import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Meditation } from "@shared/schema";
import { MeditationCard } from "@/components/meditation-card";
import { MeditationPlayer } from "@/components/meditation-player";
import { useState, useEffect } from "react";
import { apiRequest } from "@/lib/queryClient";
import { LogOut } from "lucide-react";

export default function HomePage() {
  const { user, logoutMutation } = useAuth();
  const [selected, setSelected] = useState<Meditation | null>(null);

  const { data: meditations, isLoading } = useQuery<Meditation[]>({
    queryKey: ["/api/meditations"],
  });

  const trackActivity = useMutation({
    mutationFn: async ({
      meditationId,
      status,
    }: {
      meditationId: number;
      status: "view" | "start" | "complete";
    }) => {
      await apiRequest("POST", "/api/activity", { meditationId, status });
    },
  });

  useEffect(() => {
    if (selected) {
      trackActivity.mutate({ meditationId: selected.id, status: "view" });
    }
  }, [selected?.id]);

  const categories = meditations
    ? Array.from(new Set(meditations.map((m) => m.category)))
    : [];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="fixed top-0 inset-x-0 z-40 flex items-center justify-between px-6 py-5">
        <div className="w-8" />
        <h1 className="text-lg text-foreground/90 tracking-wide">
          Dear Butterflies
        </h1>
        <button
          onClick={() => logoutMutation.mutate()}
          className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Sign out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </header>

      {/* Content */}
      <main className="pt-20 pb-12 px-5">
        {isLoading ? (
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="w-6 h-6 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
          </div>
        ) : (
          <div className="space-y-10 max-w-2xl mx-auto lg:max-w-4xl">
            {/* Greeting */}
            <div className="pt-4 pb-2">
              <p className="text-muted-foreground text-sm tracking-wide">
                Welcome back{user?.username ? `, ${user.username}` : ""}
              </p>
              <h2 className="text-3xl text-foreground mt-1">
                How are you feeling?
              </h2>
            </div>

            {categories.map((category) => {
              const items = meditations?.filter((m) => m.category === category) ?? [];
              return (
                <section key={category}>
                  <p className="text-xs text-muted-foreground uppercase tracking-[0.18em] mb-4">
                    {category}
                  </p>
                  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    {items.map((meditation) => (
                      <MeditationCard
                        key={meditation.id}
                        meditation={meditation}
                        onSelect={() => setSelected(meditation)}
                      />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>

      {/* Full-screen player */}
      {selected && (
        <MeditationPlayer
          meditation={selected}
          meditations={meditations ?? []}
          onClose={() => setSelected(null)}
          onNavigate={(m) => setSelected(m)}
          onActivityChange={(status) =>
            trackActivity.mutate({ meditationId: selected.id, status })
          }
        />
      )}
    </div>
  );
}
