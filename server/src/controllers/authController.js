import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Intern from "../models/Intern.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler, sendResponse } from "../utils/apiResponse.js";

const signToken = (user) => {
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
};

const sanitizeUser = (userDoc) => {
  const userObj = userDoc.toObject ? userDoc.toObject() : { ...userDoc };
  delete userObj.password;
  return userObj;
};

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password").populate("internProfile");
  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, "Invalid email or password");
  }

  const token = signToken(user);

  return sendResponse(res, 200, "Authenticated successfully", {
    token,
    user: sanitizeUser(user),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  return sendResponse(res, 200, "Profile retrieved successfully", {
    user: sanitizeUser(req.user),
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { phone, skills, githubUsername, bio } = req.body;

  if (req.user.role === "intern" && req.user.internProfile) {
    const internId = req.user.internProfile._id || req.user.internProfile;
    const intern = await Intern.findById(internId);
    if (!intern) {
      throw new ApiError(404, "Linked intern profile not found");
    }

    if (phone !== undefined) intern.phone = phone;
    if (skills !== undefined) intern.skills = skills;
    if (githubUsername !== undefined) intern.githubUsername = githubUsername;
    if (bio !== undefined) intern.bio = bio;

    await intern.save();
  }

  const refreshedUser = await User.findById(req.user._id).populate("internProfile");
  return sendResponse(res, 200, "Profile updated successfully", {
    user: sanitizeUser(refreshedUser),
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select("+password");
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, "Current password is incorrect");
  }

  user.password = newPassword;
  await user.save();

  return sendResponse(res, 200, "Password updated successfully");
});

export const logout = asyncHandler(async (_req, res) => {
  return sendResponse(res, 200, "Logged out successfully");
});
