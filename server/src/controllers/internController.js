import crypto from "node:crypto";
import mongoose from "mongoose";
import Intern from "../models/Intern.js";
import User from "../models/User.js";
import Task from "../models/Task.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler, sendResponse } from "../utils/apiResponse.js";
import { escapeRegex } from "../utils/regex.js";

const generateTempPassword = () => {
  return `Tmp-${crypto.randomBytes(5).toString("hex")}`;
};

export const getInterns = asyncHandler(async (req, res) => {
  const { search = "", department = "", status = "" } = req.query;

  const query = {};
  if (department && department !== "All") {
    query.department = department;
  }
  if (status && status !== "All") {
    query.status = status;
  }
  if (search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), "i");
    query.$or = [
      { name: regex },
      { email: regex },
      { department: regex },
      { phone: regex },
      { skills: regex },
    ];
  }

  const interns = await Intern.find(query).sort({ createdAt: -1 }).lean();

  const internIds = interns.map((intern) => intern._id);
  const taskCounts = await Task.aggregate([
    { $match: { assignedTo: { $in: internIds } } },
    {
      $group: {
        _id: "$assignedTo",
        assignedCount: { $sum: 1 },
        completedCount: {
          $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] },
        },
        inProgressCount: {
          $sum: { $cond: [{ $eq: ["$status", "In Progress"] }, 1, 0] },
        },
        pendingCount: {
          $sum: { $cond: [{ $eq: ["$status", "Pending"] }, 1, 0] },
        },
      },
    },
  ]);

  const countsMap = new Map(taskCounts.map((c) => [c._id.toString(), c]));

  const enrichedInterns = interns.map((intern) => {
    const counts = countsMap.get(intern._id.toString()) || {
      assignedCount: 0,
      completedCount: 0,
      inProgressCount: 0,
      pendingCount: 0,
    };
    return {
      ...intern,
      assignedCount: counts.assignedCount,
      completedCount: counts.completedCount,
      inProgressCount: counts.inProgressCount,
      pendingCount: counts.pendingCount,
    };
  });

  return sendResponse(res, 200, "Interns retrieved successfully", enrichedInterns, {
    total: enrichedInterns.length,
  });
});

export const getInternById = asyncHandler(async (req, res) => {
  const intern = await Intern.findById(req.params.id).lean();
  if (!intern) {
    throw new ApiError(404, "Intern not found");
  }

  const tasks = await Task.find({ assignedTo: intern._id })
    .sort({ deadline: 1, createdAt: -1 })
    .lean();

  return sendResponse(res, 200, "Intern profile retrieved successfully", {
    intern,
    tasks,
  });
});

export const createIntern = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    phone,
    department,
    joiningDate,
    status,
    bio,
    skills,
    githubUsername,
    password,
  } = req.body;

  const existingUser = await User.findOne({ email });
  const existingIntern = await Intern.findOne({ email });
  if (existingUser || existingIntern) {
    throw new ApiError(409, "An account with this email already exists");
  }

  const rawPassword = password && password.trim() ? password.trim() : generateTempPassword();
  const userId = new mongoose.Types.ObjectId();
  const internId = new mongoose.Types.ObjectId();

  const intern = await Intern.create({
    _id: internId,
    userId,
    name,
    email,
    phone,
    department,
    joiningDate: new Date(joiningDate),
    status: status || "Active",
    bio: bio || "",
    skills: skills || [],
    githubUsername: githubUsername || "",
  });

  try {
    await User.create({
      _id: userId,
      name,
      email,
      password: rawPassword,
      role: "intern",
      internProfile: intern._id,
    });
  } catch (err) {
    await Intern.findByIdAndDelete(intern._id);
    throw err;
  }

  return sendResponse(res, 201, "Intern created successfully", {
    intern: {
      ...intern.toObject(),
      assignedCount: 0,
      completedCount: 0,
    },
    temporaryPassword: rawPassword,
  });
});

export const updateIntern = asyncHandler(async (req, res) => {
  const intern = await Intern.findById(req.params.id);
  if (!intern) {
    throw new ApiError(404, "Intern not found");
  }

  const { name, email, phone, department, joiningDate, status, bio, skills, githubUsername } =
    req.body;

  if (email && email !== intern.email) {
    const conflict = await User.findOne({ email, _id: { $ne: intern.userId } });
    const internConflict = await Intern.findOne({ email, _id: { $ne: intern._id } });
    if (conflict || internConflict) {
      throw new ApiError(409, "Another user or intern already uses this email");
    }
  }

  if (name !== undefined) intern.name = name;
  if (email !== undefined) intern.email = email;
  if (phone !== undefined) intern.phone = phone;
  if (department !== undefined) intern.department = department;
  if (joiningDate !== undefined) intern.joiningDate = new Date(joiningDate);
  if (status !== undefined) intern.status = status;
  if (bio !== undefined) intern.bio = bio;
  if (skills !== undefined) intern.skills = skills;
  if (githubUsername !== undefined) intern.githubUsername = githubUsername;

  await intern.save();

  const userUpdate = {};
  if (name !== undefined) userUpdate.name = name;
  if (email !== undefined) userUpdate.email = email;
  if (Object.keys(userUpdate).length > 0) {
    await User.findByIdAndUpdate(intern.userId, userUpdate);
  }

  return sendResponse(res, 200, "Intern updated successfully", intern);
});

export const deleteIntern = asyncHandler(async (req, res) => {
  const intern = await Intern.findById(req.params.id);
  if (!intern) {
    throw new ApiError(404, "Intern not found");
  }

  const [deletedTasksResult] = await Promise.all([
    Task.deleteMany({ assignedTo: intern._id }),
    User.findByIdAndDelete(intern.userId),
    Intern.findByIdAndDelete(intern._id),
  ]);

  return sendResponse(res, 200, "Intern and associated records deleted successfully", {
    deletedInternId: intern._id,
    deletedTasksCount: deletedTasksResult.deletedCount || 0,
  });
});
