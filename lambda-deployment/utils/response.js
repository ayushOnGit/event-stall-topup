// utils/response.js

// Store corsOrigin in a module-level variable (will be set by index.js)
let currentCorsOrigin = 'http://localhost:3000';

const setCorsOrigin = (origin) => {
  currentCorsOrigin = origin;
};

const createResponse = (statusCode, body, headers = {}) => {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': currentCorsOrigin,
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token,x-access-token',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
      ...headers
    },
    body: JSON.stringify(body)
  };
};

const successResponse = (data, statusCode = 200) => {
  return createResponse(statusCode, {
    success: true,
    ...data
  });
};

const errorResponse = (error, statusCode = 400) => {
  let errorMessage = 'Internal server error';
  
  if (typeof error === 'string') {
    errorMessage = error;
  } else if (error && error.message) {
    errorMessage = error.message;
  } else if (error && error.error) {
    errorMessage = error.error;
  } else if (error && typeof error === 'object') {
    errorMessage = JSON.stringify(error);
  }
  
  return createResponse(statusCode, {
    success: false,
    error: errorMessage,
    ...(error && error.details && { details: error.details })
  });
};

const validationErrorResponse = (errors) => {
  return createResponse(400, {
    success: false,
    error: 'Validation failed',
    errors
  });
};

module.exports = {
  createResponse,
  successResponse,
  errorResponse,
  validationErrorResponse,
  setCorsOrigin
};
