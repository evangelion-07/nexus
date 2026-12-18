import mongoose from "mongoose";
import { ZodError } from "zod";
import { HttpError } from "../utils/http.js";

export function notFound(req, _res, next) {
  next(new HttpError(404, `Route not found: ${req.method} ${req.path}`));
}

export function errorHandler(error, _req, res, _next) {
  let status = error.status || 500;
  let message = error.message || "Unexpected server error.";
  let details = error.details;

  if (error instanceof ZodError) {
    status = 400;
    message = "Request validation failed.";
    details = error.issues.map(({ path, message: issue }) => ({ path: path.join("."), message: issue }));
  } else if (error.code === 11000) {
    status = 409;
    message = "A record with that unique value already exists.";
  } else if (error instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = "Database validation failed.";
    details = Object.values(error.errors).map((item) => ({ path: item.path, message: item.message }));
  } else if (error instanceof mongoose.Error.CastError) {
    status = 400;
    message = "The supplied identifier is invalid.";
  }

  if (status >= 500) console.error(error);
  const body = { success: false, error: { message } };
  if (details) body.error.details = details;
  return res.status(status).json(body);
}
