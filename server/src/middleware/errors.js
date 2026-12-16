import { MongoNetworkError, MongoServerSelectionError, MongoOperationTimeoutError } from "mongodb";
import { AppError } from "../utils/errors.js";

export function notFound(req, res, next) {
  next(
    new AppError(
      404,
      "NOT_FOUND",
      "Requested resource was not found"
    )
  );
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  let status = 500;
  let code = "INTERNAL_ERROR";
  let message = "Something went wrong";
  let fields;

  if (err instanceof AppError) {
    status = err.statusCode;
    code = err.code;
    message = err.message;
    fields = err.fields;
  } else if (err.type === "entity.parse.failed") {
    status = 400;
    code = "VALIDATION_ERROR";
    message = "Invalid JSON request";
  } else if (err.type === "entity.too.large") {
    status = 413;
    code = "PAYLOAD_TOO_LARGE";
    message = "Request is too large";
  } else if (err instanceof MongoNetworkError || err instanceof MongoServerSelectionError || err instanceof MongoOperationTimeoutError) {
    status = 503;
    code = "DATABASE_UNAVAILABLE";
    message = "Service temporarily unavailable.";
  } else if (err.code === 11000) {
    status = 409;
    code = err.keyPattern?.email ? "EMAIL_EXISTS" :
      err.keyPattern?.phoneNormalized ? "DUPLICATE_CUSTOMER" : "DUPLICATE_RECORD";
    message = "A matching record already exists";
  }

  res.locals.errorCode = code;

  return res.status(status).json({
    error: {
      code,
      message,
      ...(fields ? { fields } : {}),
    },
  });
}