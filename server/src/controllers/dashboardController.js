import Intern from "../models/Intern.js";
import Task from "../models/Task.js";
import { asyncHandler, sendResponse } from "../utils/apiResponse.js";

export const getDashboardStats = asyncHandler(async (_req, res) => {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const [
    totalInterns,
    activeInterns,
    totalTasks,
    completedTasks,
    pendingTasks,
    inProgressTasks,
    overdueTasks,
    pendingReviewsCount,
    internsByDepartmentAgg,
    recentSubmissions,
    upcomingDeadlines,
  ] = await Promise.all([
    Intern.countDocuments(),
    Intern.countDocuments({ status: "Active" }),
    Task.countDocuments(),
    Task.countDocuments({ status: "Completed" }),
    Task.countDocuments({ status: "Pending" }),
    Task.countDocuments({ status: "In Progress" }),
    Task.countDocuments({ status: { $ne: "Completed" }, deadline: { $lt: startOfToday } }),
    Task.countDocuments({
      "submission.isSubmitted": true,
      "submission.reviewStatus": "Pending Review",
    }),
    Intern.aggregate([
      {
        $group: {
          _id: "$department",
          count: { $sum: 1 },
          activeCount: {
            $sum: { $cond: [{ $eq: ["$status", "Active"] }, 1, 0] },
          },
          inactiveCount: {
            $sum: { $cond: [{ $ne: ["$status", "Active"] }, 1, 0] },
          },
        },
      },
      { $sort: { count: -1, _id: 1 } },
      {
        $project: {
          _id: 0,
          department: "$_id",
          count: 1,
          activeCount: 1,
          inactiveCount: 1,
        },
      },
    ]),
    Task.find({
      "submission.isSubmitted": true,
      "submission.reviewStatus": "Pending Review",
    })
      .sort({ "submission.submittedAt": -1 })
      .limit(5)
      .populate("assignedTo", "name email department status"),
    Task.find({ status: { $ne: "Completed" } })
      .sort({ deadline: 1 })
      .limit(5)
      .populate("assignedTo", "name email department status"),
  ]);

  const tasksByStatus = [
    { name: "Pending", value: pendingTasks, color: "#71717A" },
    { name: "In Progress", value: inProgressTasks, color: "#D97706" },
    { name: "Completed", value: completedTasks, color: "#059669" },
  ];

  return sendResponse(res, 200, "Dashboard metrics retrieved successfully", {
    totalInterns,
    activeInterns,
    totalTasks,
    completedTasks,
    pendingTasks,
    inProgressTasks,
    overdueTasks,
    pendingReviewsCount,
    tasksByStatus,
    internsByDepartment: internsByDepartmentAgg,
    recentSubmissions,
    upcomingDeadlines,
  });
});
