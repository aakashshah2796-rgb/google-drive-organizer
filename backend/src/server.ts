import 'dotenv/config';
import express from 'express';
import session from 'express-session';
import cors from 'cors';
import authRouter from './auth';
import apiRouter from './api';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: 'http://localhost:3000', credentials: true }));
app.use(express.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'change-me',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000 },
  })
);

app.use(authRouter);
app.use(apiRouter);

app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));
