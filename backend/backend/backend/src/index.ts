
import { Hono } from "hono";

type Bindings = {
  AI: Ai;
  ENVIRONMENT?: string;
};

type AppEnv = {
  Bindings: Bindings;
};

const app = new Hono<AppEnv>();

// Main API information
app.get("/", (c) => {
  return c.json({
    name: "KRYVON AI",
    status: "online",
    version: "1.0.0",
    message: "Welcome to KRYVON AI API"
  });
});

// Health check
app.get("/api/v1/health", (c) => {
  return c.json({
    success: true,
    service: "KRYVON AI API",
    status: "healthy"
  });
});

// API version information
app.get("/api/v1/info", (c) => {
  return c.json({
    name: "KRYVON AI",
    version: "1.0.0",
    supportedLanguages: [
      "prs",
      "fa",
      "en",
      "ar"
    ]
  });
});

export default app;
