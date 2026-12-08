import { Router } from "express";
import {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  updateTaskStatus,
  submitTask,
  reviewTask,
} from "../controllers/taskController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import {
  createTaskSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
  submitTaskSchema,
  reviewTaskSchema,
} from "../validators/schemas.js";

const router = Router();

router.use(protect);

router
  .route("/")
  .get(getTasks)
  .post(authorize("admin"), validate(createTaskSchema), createTask);

router
  .route("/:id")
  .get(getTaskById)
  .put(authorize("admin"), validate(updateTaskSchema), updateTask)
  .delete(authorize("admin"), deleteTask);

router.patch("/:id/status", validate(updateTaskStatusSchema), updateTaskStatus);
router.post("/:id/submit", authorize("intern"), validate(submitTaskSchema), submitTask);
router.patch("/:id/review", authorize("admin"), validate(reviewTaskSchema), reviewTask);

export default router;
