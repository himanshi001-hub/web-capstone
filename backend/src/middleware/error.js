const env = require('../config/env');
const { HttpError } = require('../utils/http');

// eslint-disable-next-line no-unused-vars
module.exports = (err, req, res, next) => {
  let status = 500;
  let message = 'Internal server error';
  let code;

  if (err instanceof HttpError) {
    status = err.status;
    message = err.message;
    code = err.errorCode;
  } else if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  } else if (err.name === 'CastError') {
    status = 404;
    message = 'Resource not found';
  } else if (err.code === 11000) {
    status = 409;
    message = 'That value already exists';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON body';
  } else {
    console.error(err);
    if (!env.isProd) message = err.message;
  }

  res.status(status).json({ message, code });
};
