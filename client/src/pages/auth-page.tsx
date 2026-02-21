import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { insertUserSchema } from "@shared/schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Redirect } from "wouter";
import { useState } from "react";
import type { InsertUser } from "@shared/schema";

export default function AuthPage() {
  const { user, loginMutation, registerMutation } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");

  const form = useForm<InsertUser>({
    resolver: zodResolver(insertUserSchema),
    defaultValues: { username: "", password: "" },
  });

  if (user) return <Redirect to="/" />;

  const onSubmit = (data: InsertUser) => {
    if (mode === "login") loginMutation.mutate(data);
    else registerMutation.mutate(data);
  };

  const isPending = loginMutation.isPending || registerMutation.isPending;

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      {/* Ambient glow */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-primary/8 rounded-full blur-[120px]" />
      </div>

      <div className="w-full max-w-sm relative z-10">
        {/* Wordmark */}
        <div className="text-center mb-14">
          <h1 className="text-[2.6rem] leading-tight text-foreground mb-2">
            Dear Butterflies
          </h1>
          <p className="text-muted-foreground text-xs tracking-[0.2em] uppercase">
            a space for two
          </p>
        </div>

        {/* Card */}
        <div className="bg-card/70 backdrop-blur-xl rounded-3xl border border-border/30 p-8 shadow-2xl">
          {/* Tab toggle */}
          <div className="flex gap-8 mb-8 border-b border-border/25">
            {(["login", "register"] as const).map((m) => (
              <button
                key={m}
                onClick={() => {
                  setMode(m);
                  form.reset();
                }}
                className={`pb-3 text-sm font-medium capitalize transition-all border-b-2 -mb-px ${
                  mode === m
                    ? "text-primary border-primary"
                    : "text-muted-foreground border-transparent hover:text-foreground/70"
                }`}
              >
                {m === "login" ? "Sign in" : "Create account"}
              </button>
            ))}
          </div>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <Input
              {...form.register("username")}
              placeholder="Username"
              autoComplete="username"
              className="h-12 rounded-xl bg-background/50 border-border/40 focus-visible:border-primary/60 focus-visible:ring-0 placeholder:text-muted-foreground/50"
            />
            <Input
              type="password"
              {...form.register("password")}
              placeholder="Password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              className="h-12 rounded-xl bg-background/50 border-border/40 focus-visible:border-primary/60 focus-visible:ring-0 placeholder:text-muted-foreground/50"
            />
            <Button
              type="submit"
              disabled={isPending}
              className="w-full h-12 rounded-xl mt-2 bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-sm tracking-wide transition-all"
            >
              {isPending
                ? "…"
                : mode === "login"
                ? "Sign in"
                : "Create account"}
            </Button>
          </form>

          {(form.formState.errors.username || form.formState.errors.password) && (
            <p className="text-destructive text-xs mt-3 text-center">
              {form.formState.errors.username?.message ||
                form.formState.errors.password?.message}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
