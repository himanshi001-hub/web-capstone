class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.errorCode = code;
  }
}

// Lets async route handlers throw – Express 4 doesn't catch rejected promises by itself.
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

module.exports = { HttpError, asyncHandler };
