import mongoose from "mongoose";

export const TASK_PRIORITIES = ["Low", "Medium", "High"];
export const TASK_STATUSES = ["Pending", "In Progress", "Completed"];
export const REVIEW_STATUSES = [
  "Not Submitted",
  "Pending Review",
  "Approved",
  "Changes Requested",
];

const submissionSchema = new mongoose.Schema(
  {
    version: {
      type: Number,
      default: 0,
    },
    isSubmitted: {
      type: Boolean,
      default: false,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    githubUrl: {
      type: String,
      trim: true,
      default: "",
    },
    documentLink: {
      type: String,
      trim: true,
      default: "",
    },
    submittedAt: {
      type: Date,
      default: null,
    },
    reviewStatus: {
      type: String,
      enum: REVIEW_STATUSES,
      default: "Not Submitted",
    },
    reviewedInMeeting: {
      type: Boolean,
      default: false,
    },
    adminFeedback: {
      type: String,
      trim: true,
      default: "",
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
);

const submissionHistorySchema = new mongoose.Schema(
  {
    version: {
      type: Number,
      required: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    githubUrl: {
      type: String,
      trim: true,
      default: "",
    },
    documentLink: {
      type: String,
      trim: true,
      default: "",
    },
    submittedAt: {
      type: Date,
      default: null,
    },
    reviewStatus: {
      type: String,
      enum: REVIEW_STATUSES,
      default: "Pending Review",
    },
    adminFeedback: {
      type: String,
      trim: true,
      default: "",
    },
    reviewedInMeeting: {
      type: Boolean,
      default: false,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
);

const activityLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      trim: true,
    },
    actorName: {
      type: String,
      required: true,
      trim: true,
    },
    actorRole: {
      type: String,
      enum: ["admin", "intern", "system"],
      default: "system",
    },
    note: {
      type: String,
      trim: true,
      default: "",
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Task title is required"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Task description is required"],
      trim: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Intern",
      required: [true, "Assigned intern is required"],
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    priority: {
      type: String,
      enum: TASK_PRIORITIES,
      default: "Medium",
    },
    status: {
      type: String,
      enum: TASK_STATUSES,
      default: "Pending",
      index: true,
    },
    deadline: {
      type: Date,
      required: [true, "Deadline is required"],
      index: true,
    },
    submission: {
      type: submissionSchema,
      default: () => ({}),
    },
    submissionHistory: {
      type: [submissionHistorySchema],
      default: [],
    },
    activityLog: {
      type: [activityLogSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const Task = mongoose.model("Task", taskSchema);
export default Task;
