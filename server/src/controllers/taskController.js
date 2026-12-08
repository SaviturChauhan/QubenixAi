import Task from "../models/Task.js";
import Intern from "../models/Intern.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler, sendResponse } from "../utils/apiResponse.js";
import { escapeRegex } from "../utils/regex.js";

const getInternIdFromUser = (user) => {
  if (!user.internProfile) return null;
  return user.internProfile._id ? user.internProfile._id.toString() : user.internProfile.toString();
};

const pushActivity = (task, { action, user, note = "" }) => {
  task.activityLog.push({
    action,
    actorName: user?.name || "System",
    actorRole: user?.role || "system",
    note,
    timestamp: new Date(),
  });
};

export const getTasks = asyncHandler(async (req, res) => {
  const {
    status = "",
    priority = "",
    internId = "",
    search = "",
    reviewStatus = "",
    overdue = "",
  } = req.query;

  const query = {};

  if (req.user.role === "intern") {
    const currentInternId = getInternIdFromUser(req.user);
    if (!currentInternId) {
      return sendResponse(res, 200, "Tasks retrieved successfully", [], { total: 0 });
    }
    query.assignedTo = currentInternId;
  } else if (internId && internId !== "All") {
    query.assignedTo = internId;
  }

  if (status && status !== "All") {
    query.status = status;
  }
  if (priority && priority !== "All") {
    query.priority = priority;
  }
  if (reviewStatus && reviewStatus !== "All") {
    query["submission.reviewStatus"] = reviewStatus;
  }
  if (overdue === "true") {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    query.status = { $ne: "Completed" };
    query.deadline = { $lt: startOfToday };
  }
  if (search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), "i");
    query.$or = [{ title: regex }, { description: regex }];
  }

  const tasks = await Task.find(query)
    .populate("assignedTo", "name email department status")
    .populate("createdBy", "name email")
    .sort({ deadline: 1, createdAt: -1 });

  return sendResponse(res, 200, "Tasks retrieved successfully", tasks, {
    total: tasks.length,
  });
});

export const getTaskById = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id)
    .populate("assignedTo", "name email department status phone")
    .populate("createdBy", "name email");

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  if (req.user.role === "intern") {
    const currentInternId = getInternIdFromUser(req.user);
    if (!currentInternId || task.assignedTo?._id.toString() !== currentInternId) {
      throw new ApiError(403, "You do not have permission to view this task");
    }
  }

  return sendResponse(res, 200, "Task retrieved successfully", task);
});

export const createTask = asyncHandler(async (req, res) => {
  const { title, description, assignedTo, priority, status, deadline } = req.body;

  const intern = await Intern.findById(assignedTo);
  if (!intern) {
    throw new ApiError(404, "Assigned intern not found");
  }

  const task = new Task({
    title,
    description,
    assignedTo: intern._id,
    createdBy: req.user._id,
    priority: priority || "Medium",
    status: status || "Pending",
    deadline: new Date(deadline),
  });

  pushActivity(task, {
    action: "Task Created",
    user: req.user,
    note: `Assigned to ${intern.name} (${task.priority} priority)`,
  });

  await task.save();

  const populatedTask = await Task.findById(task._id)
    .populate("assignedTo", "name email department status")
    .populate("createdBy", "name email");

  return sendResponse(res, 201, "Task assigned successfully", populatedTask);
});

export const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  const { title, description, assignedTo, priority, status, deadline, reviewedInMeeting } = req.body;
  const previousStatus = task.status;

  if (assignedTo !== undefined && assignedTo !== task.assignedTo.toString()) {
    const intern = await Intern.findById(assignedTo);
    if (!intern) {
      throw new ApiError(404, "Assigned intern not found");
    }
    task.assignedTo = intern._id;
  }

  if (title !== undefined) task.title = title;
  if (description !== undefined) task.description = description;
  if (priority !== undefined) task.priority = priority;
  if (status !== undefined) task.status = status;
  if (deadline !== undefined) task.deadline = new Date(deadline);

  if (reviewedInMeeting) {
    task.submission.reviewedInMeeting = true;
    task.submission.reviewStatus = "Approved";
    task.submission.reviewedAt = new Date();
    task.status = "Completed";
    pushActivity(task, {
      action: "Approved in Meeting",
      user: req.user,
      note: "Signed off directly during live sync",
    });
  } else if (status !== undefined && status !== previousStatus) {
    pushActivity(task, {
      action: "Status Changed",
      user: req.user,
      note: `Moved from ${previousStatus} to ${status}`,
    });
  } else {
    pushActivity(task, {
      action: "Task Updated",
      user: req.user,
      note: "Updated task details",
    });
  }

  await task.save();

  const updatedTask = await Task.findById(task._id)
    .populate("assignedTo", "name email department status")
    .populate("createdBy", "name email");

  return sendResponse(res, 200, "Task updated successfully", updatedTask);
});

export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findByIdAndDelete(req.params.id);
  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  return sendResponse(res, 200, "Task deleted successfully", { deletedTaskId: task._id });
});

export const updateTaskStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const task = await Task.findById(req.params.id);

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  if (req.user.role === "intern") {
    const currentInternId = getInternIdFromUser(req.user);
    if (!currentInternId || task.assignedTo.toString() !== currentInternId) {
      throw new ApiError(403, "You can only update status for your own tasks");
    }
    if (status === "Completed") {
      throw new ApiError(403, "Submit your work for admin review to complete a task");
    }
  }

  const previousStatus = task.status;
  if (previousStatus !== status) {
    task.status = status;
    pushActivity(task, {
      action: "Status Changed",
      user: req.user,
      note: `Moved from ${previousStatus} to ${status}`,
    });
    await task.save();
  }

  const updatedTask = await Task.findById(task._id)
    .populate("assignedTo", "name email department status")
    .populate("createdBy", "name email");

  return sendResponse(res, 200, `Task moved to ${status}`, updatedTask);
});

export const submitTask = asyncHandler(async (req, res) => {
  const { description, githubUrl, documentLink } = req.body;
  const task = await Task.findById(req.params.id);

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  const currentInternId = getInternIdFromUser(req.user);
  if (!currentInternId || task.assignedTo.toString() !== currentInternId) {
    throw new ApiError(403, "You can only submit work for tasks assigned to you");
  }
  if (task.status === "Completed") {
    throw new ApiError(400, "Completed tasks cannot be resubmitted");
  }

  const previousSub = task.submission?.toObject ? task.submission.toObject() : task.submission;
  if (previousSub?.isSubmitted) {
    task.submissionHistory.push({
      version: previousSub.version || 1,
      description: previousSub.description || "",
      githubUrl: previousSub.githubUrl || "",
      documentLink: previousSub.documentLink || "",
      submittedAt: previousSub.submittedAt || new Date(),
      reviewStatus: previousSub.reviewStatus || "Pending Review",
      adminFeedback: previousSub.adminFeedback || "",
      reviewedInMeeting: Boolean(previousSub.reviewedInMeeting),
      reviewedAt: previousSub.reviewedAt || null,
    });
  }

  const nextVersion = (previousSub?.version || 0) + 1;

  task.submission = {
    version: nextVersion,
    isSubmitted: true,
    description,
    githubUrl: githubUrl || "",
    documentLink: documentLink || "",
    submittedAt: new Date(),
    reviewStatus: "Pending Review",
    reviewedInMeeting: false,
    adminFeedback: "",
    reviewedAt: null,
  };

  if (task.status === "Pending") {
    task.status = "In Progress";
  }

  pushActivity(task, {
    action: "Work Submitted",
    user: req.user,
    note: `Submitted v${nextVersion} for review`,
  });

  await task.save();

  const updatedTask = await Task.findById(task._id)
    .populate("assignedTo", "name email department status")
    .populate("createdBy", "name email");

  return sendResponse(res, 200, `Work submitted (v${nextVersion}) for review`, updatedTask);
});

export const reviewTask = asyncHandler(async (req, res) => {
  const { reviewStatus, adminFeedback, reviewedInMeeting } = req.body;
  const task = await Task.findById(req.params.id);

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  if (!task.submission.isSubmitted && !reviewedInMeeting) {
    throw new ApiError(400, "Cannot review an unsubmitted task unless reviewed in a meeting");
  }

  const trimmedFeedback = (adminFeedback || "").trim();
  const previousReviewStatus = task.submission.reviewStatus;
  const previousFeedback = (task.submission.adminFeedback || "").trim();

  if (reviewStatus === "Changes Requested") {
    if (!trimmedFeedback) {
      throw new ApiError(400, "Feedback is required when requesting changes");
    }
    if (previousReviewStatus === "Approved" && trimmedFeedback === previousFeedback) {
      throw new ApiError(
        400,
        "Please enter updated feedback explaining the requested changes"
      );
    }
  }

  task.submission.reviewStatus = reviewStatus;
  task.submission.adminFeedback = trimmedFeedback;
  task.submission.reviewedInMeeting = Boolean(reviewedInMeeting);
  task.submission.reviewedAt = new Date();

  if (reviewStatus === "Approved") {
    task.status = "Completed";
  } else if (reviewStatus === "Changes Requested") {
    task.status = "In Progress";
  }

  const actionLabel = reviewedInMeeting
    ? reviewStatus === "Approved"
      ? "Approved in Meeting"
      : "Action Items Logged in Meeting"
    : reviewStatus === "Approved"
      ? "Submission Approved"
      : "Changes Requested";

  pushActivity(task, {
    action: actionLabel,
    user: req.user,
    note:
      trimmedFeedback ||
      (reviewedInMeeting ? "Signed off directly during live sync" : "Approved deliverable"),
  });

  await task.save();

  const updatedTask = await Task.findById(task._id)
    .populate("assignedTo", "name email department status")
    .populate("createdBy", "name email");

  return sendResponse(res, 200, `Submission marked as ${reviewStatus}`, updatedTask);
});
