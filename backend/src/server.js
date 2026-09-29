import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB } from './db.js';
import measurementRoutes from './routes/measurements.js';

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/measurements', measurementRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  app.listen(PORT, () => console.log(`🚀 Node backend running on port ${PORT}`));
});