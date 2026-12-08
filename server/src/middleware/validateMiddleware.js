import { ApiError } from "../utils/ApiError.js";

export const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const formattedErrors = result.error.issues.map((issue) => ({
      field: issue.path.join(".") || "body",
      message: issue.message,
    }));
    const firstMessage = formattedErrors[0]?.message || "Validation error";
    return next(new ApiError(400, firstMessage, formattedErrors));
  }
  req.body = result.data;
  next();
};
