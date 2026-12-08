import { Router } from "express";
import {
  getInterns,
  getInternById,
  createIntern,
  updateIntern,
  deleteIntern,
} from "../controllers/internController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import { createInternSchema, updateInternSchema } from "../validators/schemas.js";

const router = Router();

router.use(protect, authorize("admin"));

router.route("/").get(getInterns).post(validate(createInternSchema), createIntern);
router
  .route("/:id")
  .get(getInternById)
  .put(validate(updateInternSchema), updateIntern)
  .delete(deleteIntern);

export default router;
