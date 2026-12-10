import { rateLimit } from "express-rate-limit";

export const httpLimiter = rateLimit({
  windowMs: 60_000,
  limit: 50,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: "Too many requests. Please try again later.",
});
