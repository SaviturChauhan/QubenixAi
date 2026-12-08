import { ApiError } from "../utils/ApiError.js";

const buckets = new Map();

export const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  max = 30,
  message = "Too many requests. Please wait a few minutes and try again.",
} = {}) => {
  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || "unknown";
    const now = Date.now();
    const record = buckets.get(key);

    if (!record || now > record.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    record.count += 1;
    if (record.count > max) {
      const retryAfterSec = Math.ceil((record.resetAt - now) / 1000);
      res.setHeader("Retry-After", String(retryAfterSec));
      return next(new ApiError(429, message));
    }

    return next();
  };
};
