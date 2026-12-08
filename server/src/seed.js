import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import User from "./models/User.js";
import Intern from "./models/Intern.js";
import Task from "./models/Task.js";

const relativeDate = (daysOffset, hoursOffset = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  if (hoursOffset) {
    date.setHours(date.getHours() + hoursOffset);
  }
  return date;
};

const ADMIN_EMAIL = (process.env.SEED_ADMIN_EMAIL || "admin@qubenixai.com").trim().toLowerCase();
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD;
const INTERN_EMAIL = (process.env.SEED_INTERN_EMAIL || "intern@qubenixai.com").trim().toLowerCase();
const INTERN_PASSWORD = process.env.SEED_INTERN_PASSWORD;

const seedDatabase = async () => {
  try {
    if (!ADMIN_PASSWORD || !INTERN_PASSWORD) {
      console.error(
        "ERROR: Set SEED_ADMIN_PASSWORD and SEED_INTERN_PASSWORD in server/.env before running seed."
      );
      process.exit(1);
    }

    await connectDB();

    console.log("Clearing existing collections...");
    await Promise.all([Task.deleteMany({}), Intern.deleteMany({}), User.deleteMany({})]);

    console.log("Creating Admin user...");
    const adminUser = await User.create({
      name: "Nikhil Deshmukh",
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      role: "admin",
    });

    console.log("Creating 6 Intern profiles and linked User accounts...");
    const internSeedData = [
      {
        name: "Devansh Kulkarni",
        email: INTERN_EMAIL,
        phone: "+91 98230 41890",
        department: "Full-Stack Development",
        joiningDate: relativeDate(-45),
        status: "Active",
        githubUsername: "devansh-kulkarni",
        bio: "Full-stack engineering intern building internal automation workflows, React interfaces, and REST API services.",
        skills: ["React", "Node.js", "MongoDB", "Tailwind CSS", "REST APIs"],
      },
      {
        name: "Ritika Bansal",
        email: "ritika.bansal@qubenixai.com",
        phone: "+91 98114 62038",
        department: "AI & Machine Learning",
        joiningDate: relativeDate(-52),
        status: "Active",
        githubUsername: "ritika-bansal-ml",
        bio: "Working on document chunking benchmarks, retrieval evaluation harnesses, and citation verification.",
        skills: ["Python", "PyTorch", "Embeddings", "FastAPI", "Evaluation"],
      },
      {
        name: "Harshvardhan Nair",
        email: "harsh.nair@qubenixai.com",
        phone: "+91 97402 88519",
        department: "Backend Engineering",
        joiningDate: relativeDate(-34),
        status: "Active",
        githubUsername: "harsh-nair-dev",
        bio: "Designing resilient webhook queues, sliding-window rate limiters, and MongoDB query optimization.",
        skills: ["Node.js", "Express", "Redis", "MongoDB", "Docker"],
      },
      {
        name: "Tanvi Gokhale",
        email: "tanvi.gokhale@qubenixai.com",
        phone: "+91 99205 33417",
        department: "UI/UX Design",
        joiningDate: relativeDate(-28),
        status: "Active",
        githubUsername: "tanvi-design",
        bio: "Designing accessible component systems, workflow builders, and crisp data visualizations.",
        skills: ["Figma", "Design Systems", "Prototyping", "Accessibility", "CSS"],
      },
      {
        name: "Pranav Malhotra",
        email: "pranav.malhotra@qubenixai.com",
        phone: "+91 98719 50421",
        department: "AI & Machine Learning",
        joiningDate: relativeDate(-19),
        status: "Active",
        githubUsername: "pranav-malhotra",
        bio: "Building structured JSON extraction evaluations and automated regression checks for CI pipelines.",
        skills: ["Python", "JSON Schema", "Prompt Eval", "SQL", "GitHub Actions"],
      },
      {
        name: "Sneha Tiwari",
        email: "sneha.tiwari@qubenixai.com",
        phone: "+91 98451 79204",
        department: "Full-Stack Development",
        joiningDate: relativeDate(-88),
        status: "Inactive",
        githubUsername: "sneha-tiwari",
        bio: "Contributed to internal client onboarding workflows and billing webhook schema documentation.",
        skills: ["TypeScript", "Next.js", "Express", "MongoDB"],
      },
    ];

    const createdInterns = [];
    for (const item of internSeedData) {
      const userId = new mongoose.Types.ObjectId();
      const internId = new mongoose.Types.ObjectId();

      const internDoc = await Intern.create({
        _id: internId,
        userId,
        ...item,
      });

      await User.create({
        _id: userId,
        name: item.name,
        email: item.email,
        password: INTERN_PASSWORD,
        role: "intern",
        internProfile: internDoc._id,
      });

      createdInterns.push(internDoc);
    }

    const [devansh, ritika, harsh, tanvi, pranav, sneha] = createdInterns;

    console.log("Creating 12 realistic tasks with activity logs and submission history...");
    const taskSeedData = [
      {
        title: "Build Automated Webhook Retry Queue Service",
        description:
          "Implement an exponential backoff retry worker in Node.js for failed outbound integration webhooks with dead-letter logging and status metrics.",
        assignedTo: devansh._id,
        createdBy: adminUser._id,
        priority: "High",
        status: "In Progress",
        deadline: relativeDate(0), // Due today
        submission: {
          version: 1,
          isSubmitted: true,
          description:
            "Implemented exponential backoff worker with jitter, dead-letter collection persistence, and unit tests covering 5 retry attempts.",
          githubUrl: "https://github.com/SaviturChauhan/playsync-partner-finder",
          documentLink: "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API",
          submittedAt: relativeDate(-1, -4),
          reviewStatus: "Changes Requested",
          reviewedInMeeting: false,
          adminFeedback:
            "Good backoff logic. Please add an idempotency key header check before re-dispatching and document retry intervals.",
          reviewedAt: relativeDate(-1),
        },
        activityLog: [
          {
            action: "Task Created",
            actorName: adminUser.name,
            actorRole: "admin",
            note: "Assigned to Devansh Kulkarni (High priority)",
            timestamp: relativeDate(-5),
          },
          {
            action: "Status Changed",
            actorName: devansh.name,
            actorRole: "intern",
            note: "Moved from Pending to In Progress",
            timestamp: relativeDate(-4),
          },
          {
            action: "Work Submitted",
            actorName: devansh.name,
            actorRole: "intern",
            note: "Submitted v1 for review",
            timestamp: relativeDate(-1, -4),
          },
          {
            action: "Changes Requested",
            actorName: adminUser.name,
            actorRole: "admin",
            note: "Add idempotency key header check before re-dispatching",
            timestamp: relativeDate(-1),
          },
        ],
      },
      {
        title: "Create Client Portal Onboarding Checklist Widget",
        description:
          "Develop a responsive React onboarding progress widget with step completion persistence and empty-state guidance for new workspace members.",
        assignedTo: devansh._id,
        createdBy: adminUser._id,
        priority: "Medium",
        status: "Pending",
        deadline: relativeDate(4),
        activityLog: [
          {
            action: "Task Created",
            actorName: adminUser.name,
            actorRole: "admin",
            note: "Assigned to Devansh Kulkarni (Medium priority)",
            timestamp: relativeDate(-2),
          },
        ],
      },
      {
        title: "Integrate SSO Audit Log Export Endpoint",
        description:
          "Add CSV/JSON streaming export endpoint for admin authentication audit logs with date-range and actor filtering.",
        assignedTo: devansh._id,
        createdBy: adminUser._id,
        priority: "Low",
        status: "Completed",
        deadline: relativeDate(-3),
        submissionHistory: [
          {
            version: 1,
            description: "Initial buffered JSON export endpoint with basic date filtering.",
            githubUrl: "https://github.com/SaviturChauhan/portfolio",
            documentLink: "https://expressjs.com/en/guide/routing.html",
            submittedAt: relativeDate(-6),
            reviewStatus: "Changes Requested",
            adminFeedback: "Switch from in-memory array buffering to Node Transform stream for large exports.",
            reviewedInMeeting: false,
            reviewedAt: relativeDate(-5),
          },
        ],
        submission: {
          version: 2,
          isSubmitted: true,
          description:
            "Updated to streaming CSV export route with Zod query validation and verified 50k row memory footprint under 40MB.",
          githubUrl: "https://github.com/expressjs/express",
          documentLink: "https://expressjs.com/en/guide/routing.html",
          submittedAt: relativeDate(-4),
          reviewStatus: "Approved",
          reviewedInMeeting: false,
          adminFeedback: "Clean stream handling and thorough test coverage. Approved for release.",
          reviewedAt: relativeDate(-3),
        },
        activityLog: [
          {
            action: "Task Created",
            actorName: adminUser.name,
            actorRole: "admin",
            note: "Assigned to Devansh Kulkarni (Low priority)",
            timestamp: relativeDate(-8),
          },
          {
            action: "Work Submitted",
            actorName: devansh.name,
            actorRole: "intern",
            note: "Submitted v1 for review",
            timestamp: relativeDate(-6),
          },
          {
            action: "Changes Requested",
            actorName: adminUser.name,
            actorRole: "admin",
            note: "Switch to streaming export for large payloads",
            timestamp: relativeDate(-5),
          },
          {
            action: "Work Submitted",
            actorName: devansh.name,
            actorRole: "intern",
            note: "Submitted v2 for review",
            timestamp: relativeDate(-4),
          },
          {
            action: "Submission Approved",
            actorName: adminUser.name,
            actorRole: "admin",
            note: "Clean stream handling and thorough test coverage.",
            timestamp: relativeDate(-3),
          },
        ],
      },
      {
        title: "Evaluate Semantic Chunking Strategies for RAG Pipeline",
        description:
          "Benchmark fixed-token vs recursive semantic chunking across 200 enterprise PDF manuals and report retrieval MRR@5 and latency.",
        assignedTo: ritika._id,
        createdBy: adminUser._id,
        priority: "High",
        status: "In Progress",
        deadline: relativeDate(2),
        submission: {
          version: 1,
          isSubmitted: true,
          description:
            "Ran benchmark across 200 PDFs comparing 512-token overlap vs heading-aware semantic splits. Semantic splitting improved MRR@5 by 14.2%.",
          githubUrl: "https://github.com/SaviturChauhan/playsync-partner-finder",
          documentLink: "https://github.com/SaviturChauhan/playsync-partner-finder/blob/main/README.md",
          submittedAt: relativeDate(-1, 6),
          reviewStatus: "Pending Review",
          reviewedInMeeting: false,
        },
        activityLog: [
          {
            action: "Task Created",
            actorName: adminUser.name,
            actorRole: "admin",
            note: "Assigned to Ritika Bansal (High priority)",
            timestamp: relativeDate(-6),
          },
          {
            action: "Status Changed",
            actorName: ritika.name,
            actorRole: "intern",
            note: "Moved from Pending to In Progress",
            timestamp: relativeDate(-5),
          },
          {
            action: "Work Submitted",
            actorName: ritika.name,
            actorRole: "intern",
            note: "Submitted v1 for review",
            timestamp: relativeDate(-1, 6),
          },
        ],
      },
      {
        title: "Implement Citation Grounding Verifier",
        description:
          "Build a post-generation verification pass that flags unsupported claims against retrieved source chunks before returning answers.",
        assignedTo: ritika._id,
        createdBy: adminUser._id,
        priority: "High",
        status: "Pending",
        deadline: relativeDate(6),
        activityLog: [
          {
            action: "Task Created",
            actorName: adminUser.name,
            actorRole: "admin",
            note: "Assigned to Ritika Bansal (High priority)",
            timestamp: relativeDate(-1),
          },
        ],
      },
      {
        title: "Optimize Rate Limiter Middleware with Sliding Window",
        description:
          "Replace fixed-window API throttling with a Redis-backed sliding window counter per workspace API key and expose X-RateLimit headers.",
        assignedTo: harsh._id,
        createdBy: adminUser._id,
        priority: "High",
        status: "In Progress",
        deadline: relativeDate(-1), // Overdue
        submission: {
          version: 1,
          isSubmitted: true,
          description:
            "Implemented Lua-scripted sliding window limiter with standard X-RateLimit-Remaining headers and burst fallback.",
          githubUrl: "https://github.com/axios/axios",
          documentLink: "https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS",
          submittedAt: relativeDate(0, -3),
          reviewStatus: "Pending Review",
          reviewedInMeeting: false,
        },
        activityLog: [
          {
            action: "Task Created",
            actorName: adminUser.name,
            actorRole: "admin",
            note: "Assigned to Harshvardhan Nair (High priority)",
            timestamp: relativeDate(-7),
          },
          {
            action: "Status Changed",
            actorName: harsh.name,
            actorRole: "intern",
            note: "Moved from Pending to In Progress",
            timestamp: relativeDate(-5),
          },
          {
            action: "Work Submitted",
            actorName: harsh.name,
            actorRole: "intern",
            note: "Submitted v1 for review",
            timestamp: relativeDate(0, -3),
          },
        ],
      },
      {
        title: "Database Index Audit for Tenant Telemetry Collection",
        description:
          "Profile slow MongoDB aggregation queries on tenant event logs and add compound indexes to reduce P95 latency below 80ms.",
        assignedTo: harsh._id,
        createdBy: adminUser._id,
        priority: "Medium",
        status: "Completed",
        deadline: relativeDate(-5),
        submission: {
          version: 1,
          isSubmitted: true,
          description:
            "Added compound index on { tenantId: 1, eventType: 1, createdAt: -1 }. P95 query latency dropped from 420ms to 38ms.",
          githubUrl: "https://github.com/Automattic/mongoose",
          documentLink: "https://mongoosejs.com/docs/guide.html",
          submittedAt: relativeDate(-6),
          reviewStatus: "Approved",
          reviewedInMeeting: true,
          adminFeedback: "Walked through explain() plans during Friday architecture sync. Solid latency gain.",
          reviewedAt: relativeDate(-5),
        },
        activityLog: [
          {
            action: "Task Created",
            actorName: adminUser.name,
            actorRole: "admin",
            note: "Assigned to Harshvardhan Nair (Medium priority)",
            timestamp: relativeDate(-10),
          },
          {
            action: "Work Submitted",
            actorName: harsh.name,
            actorRole: "intern",
            note: "Submitted v1 for review",
            timestamp: relativeDate(-6),
          },
          {
            action: "Approved in Meeting",
            actorName: adminUser.name,
            actorRole: "admin",
            note: "Walked through explain() plans during Friday architecture sync.",
            timestamp: relativeDate(-5),
          },
        ],
      },
      {
        title: "Design Workflow Canvas Empty States & Node Inspector",
        description:
          "Create crisp UI tokens and component specs for the automation workflow node inspector drawer and status badges.",
        assignedTo: tanvi._id,
        createdBy: adminUser._id,
        priority: "Medium",
        status: "Completed",
        deadline: relativeDate(-2),
        submission: {
          version: 1,
          isSubmitted: true,
          description:
            "Delivered full component library specs for node inspector states, keyboard shortcuts, and accessible semantic status pills.",
          githubUrl: "https://github.com/tailwindlabs/tailwindcss",
          documentLink: "https://react.dev/learn",
          submittedAt: relativeDate(-3),
          reviewStatus: "Approved",
          reviewedInMeeting: true,
          adminFeedback: "Reviewed live in Monday design critique. Handed off cleanly to frontend.",
          reviewedAt: relativeDate(-2),
        },
        activityLog: [
          {
            action: "Task Created",
            actorName: adminUser.name,
            actorRole: "admin",
            note: "Assigned to Tanvi Gokhale (Medium priority)",
            timestamp: relativeDate(-7),
          },
          {
            action: "Work Submitted",
            actorName: tanvi.name,
            actorRole: "intern",
            note: "Submitted v1 for review",
            timestamp: relativeDate(-3),
          },
          {
            action: "Approved in Meeting",
            actorName: adminUser.name,
            actorRole: "admin",
            note: "Reviewed live in Monday design critique.",
            timestamp: relativeDate(-2),
          },
        ],
      },
      {
        title: "Conduct Usability Walkthrough on Intern Portal Navigation",
        description:
          "Synthesize 5 internal user testing sessions and propose simplified sidebar grouping and mobile drawer improvements.",
        assignedTo: tanvi._id,
        createdBy: adminUser._id,
        priority: "Low",
        status: "Pending",
        deadline: relativeDate(7),
        activityLog: [
          {
            action: "Task Created",
            actorName: adminUser.name,
            actorRole: "admin",
            note: "Assigned to Tanvi Gokhale (Low priority)",
            timestamp: relativeDate(-1),
          },
        ],
      },
      {
        title: "Build Structured Invoice JSON Extraction Benchmark",
        description:
          "Create a 50-sample validation dataset of multi-page vendor invoices and measure schema adherence across model temperatures.",
        assignedTo: pranav._id,
        createdBy: adminUser._id,
        priority: "High",
        status: "In Progress",
        deadline: relativeDate(3),
        activityLog: [
          {
            action: "Task Created",
            actorName: adminUser.name,
            actorRole: "admin",
            note: "Assigned to Pranav Malhotra (High priority)",
            timestamp: relativeDate(-3),
          },
          {
            action: "Status Changed",
            actorName: pranav.name,
            actorRole: "intern",
            note: "Moved from Pending to In Progress",
            timestamp: relativeDate(-2),
          },
        ],
      },
      {
        title: "Add Automated Prompt Regression Check to CI",
        description:
          "Write a GitHub Actions script that executes golden test prompts on pull requests and posts accuracy delta comments.",
        assignedTo: pranav._id,
        createdBy: adminUser._id,
        priority: "Medium",
        status: "Pending",
        deadline: relativeDate(9),
        activityLog: [
          {
            action: "Task Created",
            actorName: adminUser.name,
            actorRole: "admin",
            note: "Assigned to Pranav Malhotra (Medium priority)",
            timestamp: relativeDate(-1),
          },
        ],
      },
      {
        title: "Document Legacy Billing Webhook Payload Schemas",
        description:
          "Archive v1 billing webhook event payload examples and migration notes before sunsetting deprecated endpoints.",
        assignedTo: sneha._id,
        createdBy: adminUser._id,
        priority: "Low",
        status: "Completed",
        deadline: relativeDate(-11),
        submissionHistory: [
          {
            version: 1,
            description: "Drafted v1 payload examples for invoice.paid and customer.updated.",
            githubUrl: "https://github.com/SaviturChauhan/portfolio",
            documentLink: "https://vitejs.dev/guide/",
            submittedAt: relativeDate(-14),
            reviewStatus: "Changes Requested",
            adminFeedback: "Please include the remaining 7 webhook event schemas and migration diff table.",
            reviewedInMeeting: false,
            reviewedAt: relativeDate(-13),
          },
        ],
        submission: {
          version: 2,
          isSubmitted: true,
          description:
            "Documented all 9 v1 webhook schemas with JSON Schema definitions and v2 mapping table.",
          githubUrl: "https://github.com/SaviturChauhan/portfolio",
          documentLink: "https://vitejs.dev/guide/",
          submittedAt: relativeDate(-12),
          reviewStatus: "Approved",
          reviewedInMeeting: false,
          adminFeedback: "Complete and clear migration guide.",
          reviewedAt: relativeDate(-11),
        },
        activityLog: [
          {
            action: "Task Created",
            actorName: adminUser.name,
            actorRole: "admin",
            note: "Assigned to Sneha Tiwari (Low priority)",
            timestamp: relativeDate(-16),
          },
          {
            action: "Work Submitted",
            actorName: sneha.name,
            actorRole: "intern",
            note: "Submitted v1 for review",
            timestamp: relativeDate(-14),
          },
          {
            action: "Changes Requested",
            actorName: adminUser.name,
            actorRole: "admin",
            note: "Include remaining 7 webhook schemas",
            timestamp: relativeDate(-13),
          },
          {
            action: "Work Submitted",
            actorName: sneha.name,
            actorRole: "intern",
            note: "Submitted v2 for review",
            timestamp: relativeDate(-12),
          },
          {
            action: "Submission Approved",
            actorName: adminUser.name,
            actorRole: "admin",
            note: "Complete and clear migration guide.",
            timestamp: relativeDate(-11),
          },
        ],
      },
    ];

    await Task.insertMany(taskSeedData);

    console.log("Seed completed successfully!");
    console.log("------------------------------------------");
    console.log(`Admin seeded:  ${ADMIN_EMAIL}`);
    console.log(`Intern seeded: ${INTERN_EMAIL}`);
    console.log("Interns seeded:", createdInterns.length);
    console.log("Tasks seeded:  ", taskSeedData.length);
    console.log("------------------------------------------");
    process.exit(0);
  } catch (error) {
    console.error("Seed error:", error);
    process.exit(1);
  }
};

seedDatabase();
