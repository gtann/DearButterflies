import express from 'express';
import { requireAdmin } from '../middleware/admin';
import { storage } from '../storage';
import { insertMeditationSchema } from '@shared/schema';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = express.Router();

// Setup multer for file uploads
const upload = multer({
  storage: multer.diskStorage({
    destination: function (req, file, cb) {
      const type = file.mimetype.startsWith('audio/') ? 'audio' : 'images';
      const dir = path.join(__dirname, '../../public', type);

      // Create directory if it doesn't exist
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      cb(null, dir);
    },
    filename: function (req, file, cb) {
      // Generate unique filename
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, uniqueSuffix + path.extname(file.originalname));
    }
  }),
  fileFilter: function (req, file, cb) {
    if (file.mimetype.startsWith('audio/') || file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  },
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  }
});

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

// Update the stats endpoint to include more detailed statistics
router.get('/stats', async (_req, res) => {
  try {
    // Get basic meditation stats
    const stats = await storage.getMeditationStats();

    // Get category stats
    const categoryStats = await storage.getMeditationStatsByCategory();

    // Get total plays and unique users
    const totalPlays = stats.reduce((sum, stat) => sum + Number(stat.starts) + Number(stat.completes), 0);
    const uniqueUsers = await storage.getUniqueUsersCount();

    // Get daily activity for the past 30 days
    const dailyActivity = await storage.getDailyMeditationActivity(30);

    res.json({
      meditations: stats,
      categories: categoryStats,
      summary: {
        totalPlays,
        uniqueUsers,
        totalMeditations: stats.length,
      },
      dailyActivity,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch statistics' });
  }
});

// Handle audio file uploads
router.post('/upload/audio', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded' });
  }

  const url = `/audio/${req.file.filename}`;
  res.json({ url });
});

// Handle image file uploads
router.post('/upload/image', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded' });
  }

  const url = `/images/${req.file.filename}`;
  res.json({ url });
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

// Delete meditation
router.delete('/meditations/:id', async (req, res) => {
  try {
    const deleted = await storage.deleteMeditation(parseInt(req.params.id));
    if (!deleted) {
      return res.status(404).json({ message: 'Meditation not found' });
    }
    res.sendStatus(200);
  } catch (error) {
    res.status(400).json({ message: 'Failed to delete meditation' });
  }
});

export default router;