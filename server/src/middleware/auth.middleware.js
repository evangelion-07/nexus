import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { asyncHandler, HttpError } from "../utils/http.js";

export const authenticate = asyncHandler(async (req, _res, next) => {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) throw new HttpError(401, "A valid access token is required.");
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new HttpError(401, "The access token is invalid or expired.");
  }
  if (!payload.sub) throw new HttpError(401, "The access token is invalid or expired.");
  const user = await User.findById(payload.sub).select("name email");
  if (!user) throw new HttpError(401, "The access token is invalid or expired.");
  req.user = user;
  next();
});
