import { User } from "../models/User.js";
import { asyncHandler, HttpError, sendData } from "../utils/http.js";

export const getProfile = asyncHandler(async (req, res) => sendData(res, { id: req.user.id, name: req.user.name, email: req.user.email }));

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.user.id, { $set: req.body }, { returnDocument: "after", runValidators: true }).select("name email");
  if (!user) throw new HttpError(404, "User not found.");
  return sendData(res, { id: user.id, name: user.name, email: user.email });
});
