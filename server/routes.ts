import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";

export function registerRoutes(app: Express): Server {
  setupAuth(app);

  app.get("/api/meditations", async (req, res) => {
    const meditations = await storage.getMeditations();
    res.json(meditations);
  });

  app.get("/api/meditations/category/:category", async (req, res) => {
    const meditations = await storage.getMeditationsByCategory(req.params.category);
    res.json(meditations);
  });

  app.post("/api/activity", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { meditationId } = req.body;
    await storage.trackUserActivity(req.user!.id, meditationId);
    res.sendStatus(200);
  });

  app.get("/api/activity", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const activity = await storage.getUserActivity(req.user!.id);
    res.json(activity);
  });

  const httpServer = createServer(app);
  return httpServer;
}
