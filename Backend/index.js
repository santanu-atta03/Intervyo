// backend/server.js
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import passport from "./config/Passport.js";
import authRoutes from "./routes/User.route.js";
import accountRoutes from "./routes/account.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import { handleRazorpayWebhook } from "./controllers/Payment.controller.js";

import interviewRoute from "./routes/interview.route.js";
import learningHubRoutes from "./routes/learningHub.routes.js";
import quizRoutes from "./routes/quiz.routes.js";
import aiRoutes from "./routes/aiRoutes.js";
import dashboardRoutes from "./routes/Dashboard.route.js";
import leaderboardRoutes from "./routes/Leaderboard.routes.js";
import companyRecommendationRoutes from './routes/companyRecommendation.routes.js';
import calendarRoutes from './routes/calendar.routes.js';
import questionDatabaseRoutes from './routes/questionDatabase.routes.js';
import buddyMatchRoutes from './routes/buddyMatch.routes.js';
import interviewSocket from "./sockets/InterviewSocket.js";
import achievementRoutes from "./routes/achievement.routes.js";
import chatbotRoutes from "./routes/chatbot.route.js";
import notificationRoutes from "./routes/notification.route.js";
import blogRoutes from "./routes/blog.routes.js";
import profileRoutes from "./routes/Profile.route.js";
import emotionRoutes from "./routes/emotion.routes.js";
import analyticsRoutes from "./routes/analytics.route.js";
import newsletterRoutes from "./routes/newsletter.routes.js";
import contactRoutes from './routes/contact.routes.js';
import careerRoutes from './routes/career.routes.js';
import replayRoutes from './routes/replay.routes.js';
import attackPlanRoutes from './routes/attackPlan.routes.js';
import { dbConnect } from "./config/db.js";
import logger from "./utils/logger.js";
import evaluationQueue from "./services/evaluationQueue.service.js";
import { apiLimiter } from "./middlewares/rateLimiter.js";
import errorHandler from "./middlewares/error.middleware.js";
import fileUpload from "express-fileupload";
import http from "http";
import { Server } from "socket.io";
import cookieParser from "cookie-parser";
import os from "os";

dotenv.config({ path: fileURLToPath(new URL("./.env", import.meta.url)) });

const app = express();
app.set("trust proxy", 1);

const server = http.createServer(app);
const socketOrigins = [
  "https://intervyo.xyz",
  "https://www.intervyo.xyz",
  "https://intervyo-sage.vercel.app",
  "http://localhost:5173",
  "http://localhost:5174",
];

const io = new Server(server, {
  cors: {
    origin: socketOrigins,
    methods: ["GET", "POST"],
    credentials: true,
  },
});
app.set("io", io);

app.use(cookieParser());
app.use(helmet());

const allowedOrigins = [
  "https://intervyo.xyz",
  "https://intervyo.tech",
  "https://www.intervyo.xyz",
  "https://www.intervyo.tech",
  "https://intervyo-sage.vercel.app",
  "http://localhost:5173",
  "http://localhost:5174",
];

app.use(
  cors({
    origin: function (origin, callback) {
      // allow server-to-server & Postman
      if (!origin) return callback(null, true);

      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        return callback(null, false);
      }
    },
    credentials: true,
  }),
);

app.post(
  "/api/payments/webhook",
  express.raw({ type: "application/json" }),
  handleRazorpayWebhook,
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(apiLimiter);
app.use(
  fileUpload({
    useTempFiles: true,
    tempFileDir: os.tmpdir(),
  }),
);

// Initialize Passport
app.use(passport.initialize());

interviewSocket(io);
dbConnect();

if (process.env.NODE_ENV !== "test") {
  mongoose.connection.once("open", () => {
    evaluationQueue.recoverPendingEvaluations().catch((err) => {
      logger.error("Evaluation queue recovery error:", err);
    });
  });

  if (process.env.REDIS_URL) {
    Promise.all([
      import("@socket.io/redis-adapter"),
      import("redis"),
    ])
      .then(async ([{ createAdapter }, { createClient }]) => {
        const pubClient = createClient({ url: process.env.REDIS_URL });
        const subClient = pubClient.duplicate();
        await Promise.all([pubClient.connect(), subClient.connect()]);
        io.adapter(createAdapter(pubClient, subClient));
        logger.info("Socket.IO Redis adapter enabled");
      })
      .catch((err) => {
        logger.warn("Redis adapter not configured or failed to load; using in-memory adapter", {
          error: err.message,
        });
      });
  }
}

app.use('/api/contact', contactRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/account", accountRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/interview", interviewRoute);
app.use("/api/interviews", interviewRoute); // Allow plural for compatibility, but use the same route file
app.use("/api/ai", aiRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/leaderboard", leaderboardRoutes);
app.use("/api/learning-hub", learningHubRoutes);
app.use("/api/quiz", quizRoutes);
app.use("/api", blogRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/achievements", achievementRoutes);
app.use("/api/chatbot", chatbotRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/newsletter", newsletterRoutes);
app.use('/api/recommendations', companyRecommendationRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/questions', questionDatabaseRoutes);
app.use('/api/buddy', buddyMatchRoutes);
app.use('/api/career', careerRoutes);
app.use('/api/replay', replayRoutes);
app.use('/api/attack-plan', attackPlanRoutes);

// Emotion metrics routes
app.use("/api/interviews", emotionRoutes);

// Health check with service status
app.get("/api/health", async (req, res) => {
  const health = {
    status: "ok",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || "development",
    services: {
      database: "unknown",
      server: "ok",
      realtime: "ok",
      evaluationQueue: evaluationQueue.getMetrics(),
    }
  };

  try {
    // Check database connection
    const dbState = mongoose.connection.readyState;
    health.services.database = dbState === 1 ? "connected" : "disconnected";

    if (dbState !== 1) {
      health.status = "degraded";
      return res.status(503).json(health);
    }

    res.json(health);
  } catch (error) {
    health.status = "error";
    health.error = error.message;
    res.status(503).json(health);
  }
});

app.use((err, req, res, next) => {
  logger.error("Server Error:", err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;
if (process.env.NODE_ENV !== "test") {
  server.listen(PORT, () => {
    logger.info(`Server running on port ${PORT}`);
  });
}

const gracefulShutdown = async (signal) => {
  logger.warn(`${signal} received. Starting graceful shutdown...`);

  try {
    // Close server to stop accepting new connections
    server.close(() => {
      logger.info('HTTP server closed');
    });

    // Close database connection
    await mongoose.connection.close(false);
    logger.info('MongoDB connection closed');

    process.exit(0);
  } catch (error) {
    logger.error('Error during graceful shutdown:', error);
  }
};
// Listen for termination signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  gracefulShutdown('uncaughtException');
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection:', { reason, promise });
  gracefulShutdown('unhandledRejection');
});

export { app, server };
