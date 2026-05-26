import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import { handleContext, handleRecommendations, handleGeocode } from "./routes/recommendations";
import { handleEvents } from "./routes/events";
import { handleChat, handleListModels } from "./routes/chat";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);
  app.get("/api/context", handleContext);
  app.get("/api/geocode", handleGeocode);
  app.post("/api/recommendations", handleRecommendations);
  app.get("/api/events", handleEvents);
  app.post("/api/chat", handleChat);
  app.get("/api/gemini-models", handleListModels);

  return app;
}
