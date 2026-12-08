import mongoose from "mongoose";

export const DEPARTMENTS = [
  "AI & Machine Learning",
  "Full-Stack Development",
  "Backend Engineering",
  "Frontend Engineering",
  "UI/UX Design",
  "Data Science",
  "DevOps",
];

export const INTERN_STATUSES = ["Active", "Inactive", "Completed"];

const internSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, "Intern name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Intern email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
    },
    department: {
      type: String,
      enum: DEPARTMENTS,
      required: [true, "Department is required"],
    },
    joiningDate: {
      type: Date,
      required: [true, "Joining date is required"],
    },
    status: {
      type: String,
      enum: INTERN_STATUSES,
      default: "Active",
      index: true,
    },
    bio: {
      type: String,
      trim: true,
      default: "",
    },
    skills: {
      type: [String],
      default: [],
    },
    githubUsername: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

const Intern = mongoose.model("Intern", internSchema);
export default Intern;
