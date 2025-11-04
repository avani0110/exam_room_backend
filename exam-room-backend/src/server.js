import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import authRouter from './controllers/auth.js';
import allocateRouter from './controllers/allocate.js';
import reportsRouter from './controllers/reports.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors()); // allow all origins by default
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use('/api/auth', authRouter);
app.use('/api', allocateRouter);
app.use('/api', reportsRouter);

// serve generated files for convenience
app.use('/outputs', express.static(path.join(__dirname, '../outputs')));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});
