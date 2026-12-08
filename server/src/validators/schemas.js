import { z } from "zod";
import { DEPARTMENTS, INTERN_STATUSES } from "../models/Intern.js";
import { TASK_PRIORITIES, TASK_STATUSES } from "../models/Task.js";

const optionalHttpUrl = z
  .string()
  .trim()
  .optional()
  .default("")
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Must be a valid http:// or https:// URL" }
  );

export const loginSchema = z.object({
  email: z.string().trim().email("Please provide a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const updateProfileSchema = z.object({
  phone: z.string().trim().min(7, "Phone number must be at least 7 characters").optional(),
  skills: z.array(z.string().trim().min(1)).optional(),
  githubUsername: z.string().trim().max(64, "GitHub username is too long").optional(),
  bio: z.string().trim().max(500, "Bio cannot exceed 500 characters").optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters")
    .max(100, "Password is too long"),
});

export const createInternSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: z.string().trim().email("Please provide a valid email address").toLowerCase(),
  phone: z.string().trim().min(7, "Phone number must be at least 7 characters"),
  department: z.enum(DEPARTMENTS, {
    errorMap: () => ({ message: "Please select a valid department" }),
  }),
  joiningDate: z.string().refine((d) => !Number.isNaN(Date.parse(d)), {
    message: "Please provide a valid joining date",
  }),
  status: z.enum(INTERN_STATUSES).optional().default("Active"),
  bio: z.string().trim().optional().default(""),
  skills: z.array(z.string().trim().min(1)).optional().default([]),
  githubUsername: z.string().trim().optional().default(""),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .optional()
    .or(z.literal("")),
});

export const updateInternSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").optional(),
  email: z.string().trim().email("Please provide a valid email address").toLowerCase().optional(),
  phone: z.string().trim().min(7, "Phone number must be at least 7 characters").optional(),
  department: z
    .enum(DEPARTMENTS, {
      errorMap: () => ({ message: "Please select a valid department" }),
    })
    .optional(),
  joiningDate: z
    .string()
    .refine((d) => !Number.isNaN(Date.parse(d)), {
      message: "Please provide a valid joining date",
    })
    .optional(),
  status: z.enum(INTERN_STATUSES).optional(),
  bio: z.string().trim().optional(),
  skills: z.array(z.string().trim().min(1)).optional(),
  githubUsername: z.string().trim().optional(),
});

export const createTaskSchema = z.object({
  title: z.string().trim().min(3, "Task title must be at least 3 characters"),
  description: z.string().trim().min(10, "Task description must be at least 10 characters"),
  assignedTo: z.string().trim().min(1, "Please assign this task to an intern"),
  priority: z.enum(TASK_PRIORITIES).optional().default("Medium"),
  status: z.enum(TASK_STATUSES).optional().default("Pending"),
  deadline: z.string().refine((d) => !Number.isNaN(Date.parse(d)), {
    message: "Please provide a valid deadline date",
  }),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(3, "Task title must be at least 3 characters").optional(),
  description: z.string().trim().min(10, "Task description must be at least 10 characters").optional(),
  assignedTo: z.string().trim().min(1).optional(),
  priority: z.enum(TASK_PRIORITIES).optional(),
  status: z.enum(TASK_STATUSES).optional(),
  deadline: z
    .string()
    .refine((d) => !Number.isNaN(Date.parse(d)), {
      message: "Please provide a valid deadline date",
    })
    .optional(),
  reviewedInMeeting: z.boolean().optional(),
});

export const updateTaskStatusSchema = z.object({
  status: z.enum(TASK_STATUSES, {
    errorMap: () => ({ message: "Status must be Pending, In Progress, or Completed" }),
  }),
});

export const submitTaskSchema = z
  .object({
    description: z.string().trim().min(10, "Submission description must be at least 10 characters"),
    githubUrl: optionalHttpUrl,
    documentLink: optionalHttpUrl,
  })
  .refine(
    (data) => Boolean(data.githubUrl || data.documentLink || data.description.length >= 25),
    {
      message: "Provide a GitHub/document link or a detailed description (at least 25 characters)",
      path: ["githubUrl"],
    }
  );

export const reviewTaskSchema = z.object({
  reviewStatus: z.enum(["Approved", "Changes Requested"], {
    errorMap: () => ({ message: "Review status must be Approved or Changes Requested" }),
  }),
  adminFeedback: z.string().trim().optional().default(""),
  reviewedInMeeting: z.boolean().optional().default(false),
});
