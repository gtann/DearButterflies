import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { User, Meditation, insertMeditationSchema } from "@shared/schema";
import { Loader2, Plus } from "lucide-react";
import { queryClient } from "@/lib/queryClient";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

interface MeditationStat {
  meditationId: number;
  title: string;
  plays: number;
}

interface Stats {
  meditations: MeditationStat[];
  categories: { category: string; plays: number }[];
  summary: {
    totalPlays: number;
    uniqueUsers: number;
    totalMeditations: number;
  };
  dailyActivity: { date: string; plays: number }[];
}

export default function AdminDashboard() {
  const { toast } = useToast();
  const [editingMeditation, setEditingMeditation] = useState<Meditation | null>(null);

  const { data: users, isLoading: usersLoading } = useQuery<User[]>({
    queryKey: ['/api/admin/users'],
    retry: false,
  });

  const { data: stats, isLoading: statsLoading } = useQuery<Stats>({
    queryKey: ['/api/admin/stats'],
    retry: false,
  });

  const { data: meditations, isLoading: meditationsLoading } = useQuery<Meditation[]>({
    queryKey: ['/api/admin/meditations'],
    retry: false,
  });

  const form = useForm({
    resolver: zodResolver(insertMeditationSchema),
    defaultValues: {
      title: '',
      description: '',
      category: '',
      duration: 0,
      audioUrl: '',
      imageUrl: '',
    },
  });

  useEffect(() => {
    if (editingMeditation) {
      form.reset(editingMeditation);
    }
  }, [editingMeditation, form]);

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch('/api/admin/meditations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to create meditation');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/meditations'] });
      toast({ title: 'Success', description: 'Meditation created successfully' });
      form.reset();
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch(`/api/admin/meditations/${editingMeditation?.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to update meditation');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/meditations'] });
      toast({ title: 'Success', description: 'Meditation updated successfully' });
      setEditingMeditation(null);
      form.reset();
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/admin/meditations/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete meditation');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/meditations'] });
      toast({ title: 'Success', description: 'Meditation deleted successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  if (usersLoading || statsLoading || meditationsLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-border" />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 bg-background text-foreground">
      <h1 className="text-3xl font-bold mb-6">Admin Dashboard</h1>

      <Tabs defaultValue="users" className="bg-background">
        <TabsList className="bg-muted">
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="stats">Statistics</TabsTrigger>
          <TabsTrigger value="content">Content</TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <Card className="bg-card">
            <CardHeader>
              <CardTitle>User Management</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4">
                {users && users.map((user: User) => (
                  <div key={user.id} className="flex items-center justify-between p-4 border rounded bg-background">
                    <div>
                      <p className="font-medium">{user.username}</p>
                      <p className="text-sm text-muted-foreground">ID: {user.id}</p>
                    </div>
                    {user.isAdmin && <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">Admin</span>}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="stats">
          <Card className="bg-card">
            <CardHeader>
              <CardTitle>Meditation Statistics</CardTitle>
            </CardHeader>
            <CardContent>
              {stats && (
                <div className="space-y-8">
                  <div className="grid gap-4 md:grid-cols-3">
                    <Card className="bg-background">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Total Plays</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{stats.summary.totalPlays}</div>
                      </CardContent>
                    </Card>
                    <Card className="bg-background">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Unique Users</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{stats.summary.uniqueUsers}</div>
                      </CardContent>
                    </Card>
                    <Card className="bg-background">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Total Meditations</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{stats.summary.totalMeditations}</div>
                      </CardContent>
                    </Card>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold mb-4">Popular Meditations</h3>
                    <div className="space-y-4">
                      {stats.meditations.map((stat) => (
                        <div key={stat.meditationId} className="flex items-center justify-between p-4 border rounded bg-background">
                          <div>
                            <p className="font-medium">{stat.title}</p>
                            <p className="text-sm text-muted-foreground">ID: {stat.meditationId}</p>
                          </div>
                          <span className="text-lg font-semibold">{stat.plays} plays</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold mb-4">Category Statistics</h3>
                    <div className="space-y-4">
                      {stats.categories.map((cat) => (
                        <div key={cat.category} className="flex items-center justify-between p-4 border rounded bg-background">
                          <p className="font-medium">{cat.category}</p>
                          <span className="text-lg font-semibold">{cat.plays} plays</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              {(!stats || (stats.meditations.length === 0 && stats.categories.length === 0)) && (
                <p className="text-muted-foreground">No meditation activity recorded yet.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="content">
          <Card className="bg-card">
            <CardHeader>
              <CardTitle>Content Management</CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(editingMeditation ? updateMutation.mutate : createMutation.mutate)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Title</FormLabel>
                        <FormControl>
                          <Input {...field} className="bg-background" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea {...field} className="bg-background" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <FormControl>
                          <Input {...field} className="bg-background" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="duration"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Duration (seconds)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            {...field}
                            onChange={e => field.onChange(parseInt(e.target.value))}
                            className="bg-background"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="space-y-4">
                    <div>
                      <FormLabel>Audio File</FormLabel>
                      <div className="flex gap-2 items-center mt-1.5">
                        <Input
                          type="file"
                          accept="audio/*"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const formData = new FormData();
                              formData.append('file', file);

                              try {
                                const response = await fetch('/api/admin/upload/audio', {
                                  method: 'POST',
                                  body: formData,
                                });

                                if (!response.ok) throw new Error('Upload failed');

                                const { url } = await response.json();
                                form.setValue('audioUrl', url);
                                toast({
                                  title: 'Success',
                                  description: 'Audio file uploaded successfully',
                                });
                              } catch (error) {
                                toast({
                                  title: 'Error',
                                  description: 'Failed to upload audio file',
                                  variant: 'destructive',
                                });
                              }
                            }
                          }}
                          className="bg-background"
                        />
                      </div>
                    </div>

                    <div>
                      <FormLabel>Image File</FormLabel>
                      <div className="flex gap-2 items-center mt-1.5">
                        <Input
                          type="file"
                          accept="image/*"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const formData = new FormData();
                              formData.append('file', file);

                              try {
                                const response = await fetch('/api/admin/upload/image', {
                                  method: 'POST',
                                  body: formData,
                                });

                                if (!response.ok) throw new Error('Upload failed');

                                const { url } = await response.json();
                                form.setValue('imageUrl', url);
                                toast({
                                  title: 'Success',
                                  description: 'Image file uploaded successfully',
                                });
                              } catch (error) {
                                toast({
                                  title: 'Error',
                                  description: 'Failed to upload image file',
                                  variant: 'destructive',
                                });
                              }
                            }
                          }}
                          className="bg-background"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    {editingMeditation && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setEditingMeditation(null);
                          form.reset();
                        }}
                      >
                        Cancel
                      </Button>
                    )}
                    <Button type="submit">
                      {editingMeditation ? 'Update' : 'Create'} Meditation
                    </Button>
                  </div>
                </form>
              </Form>

              <div className="mt-8 space-y-4">
                <h3 className="text-lg font-semibold">Existing Meditations</h3>
                {meditations && meditations.map((meditation) => (
                  <div key={meditation.id} className="flex items-center justify-between p-4 border rounded bg-background">
                    <div>
                      <p className="font-medium">{meditation.title}</p>
                      <p className="text-sm text-muted-foreground">{meditation.category} - {meditation.duration}s</p>
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={() => setEditingMeditation(meditation)} variant="outline">
                        Edit
                      </Button>
                      <Button
                        onClick={() => {
                          if (window.confirm('Are you sure you want to delete this meditation?')) {
                            deleteMutation.mutate(meditation.id);
                          }
                        }}
                        variant="destructive"
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}