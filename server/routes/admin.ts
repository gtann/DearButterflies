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

// Get meditation statistics
router.get('/stats', async (_req, res) => {
  const stats = await storage.getMeditationStats();
  res.json(stats);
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

export default router;