import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { config } from '../config/index.js';

const router = Router();
router.use(authMiddleware);

router.post('/', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Archivo requerido' });

  const url = `/uploads/${req.file.filename}`;
  res.json({
    url,
    filename: req.file.originalname,
    size: req.file.size,
    mimetype: req.file.mimetype,
  });
});

router.post('/multiple', upload.array('files', 5), (req, res) => {
  const files = (req.files as Express.Multer.File[]) || [];
  res.json(files.map((f) => ({
    url: `/uploads/${f.filename}`,
    filename: f.originalname,
    size: f.size,
    mimetype: f.mimetype,
  })));
});

export default router;
