import express from 'express';
import cors from 'cors';
import apiRoutes from './routes';
import { errorHandler } from './middlewares/errorHandler';

const app = express();

app.use(
  cors({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  })
);
app.use(express.json());

app.use('/api', apiRoutes);

app.use(errorHandler);

export default app;