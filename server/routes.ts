import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import path from "path";
import { fileURLToPath } from "url";
import express from 'express';
import adminRouter from './routes/admin';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function registerRoutes(app: Express): Server {
  setupAuth(app);

  // Serve static files from the public directory
  app.use('/images', express.static(path.join(__dirname, '../public/images')));
  app.use('/audio', express.static(path.join(__dirname, '../public/audio')));

  // Mount admin routes
  app.use('/api/admin', adminRouter);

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
    const { meditationId, status } = req.body;
    await storage.trackUserActivity(req.user!.id, meditationId, status);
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