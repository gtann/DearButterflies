import express from 'express';
import { requireAdmin } from '../middleware/admin';
import { storage } from '../storage';
import { insertMeditationSchema } from '@shared/schema';

const router = express.Router();

// All routes in this router are protected by requireAdmin middleware
router.use(requireAdmin);

// Get all users
router.get('/users', async (_req, res) => {
  const users = await storage.getAllUsers();
  res.json(users);
});

// Get all meditations
router.get('/meditations', async (_req, res) => {
  const meditations = await storage.getMeditations();
  res.json(meditations);
});

// Get meditation statistics
router.get('/stats', async (_req, res) => {
  const stats = await storage.getMeditationStats();
  res.json(stats);
});

// Create new meditation content
router.post('/meditations', async (req, res) => {
  try {
    const meditation = insertMeditationSchema.parse(req.body);
    const created = await storage.createMeditation(meditation);
    res.status(201).json(created);
  } catch (error) {
    res.status(400).json({ message: 'Invalid meditation data' });
  }
});

// Update meditation content
router.patch('/meditations/:id', async (req, res) => {
  try {
    const updated = await storage.updateMeditation(
      parseInt(req.params.id),
      req.body
    );
    if (!updated) {
      return res.status(404).json({ message: 'Meditation not found' });
    }
    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: 'Invalid meditation data' });
  }
});

export default router;