import { validationResult } from 'express-validator';

// Error handler middleware
export const errorHandler = (err, req, res, next) => {
    console.error('Error:', err);

    // Default error
    let error = {
        status: err.status || 500,
        message: err.message || 'Internal Server Error'
    };

    // Database errors
    if (err.code === 'ER_DUP_ENTRY') {
        error.status = 400;
        if (err.message.includes('email')) {
            error.message = 'Email already exists';
        } else if (err.message.includes('username')) {
            error.message = 'Username already exists';
        } else {
            error.message = 'Duplicate entry';
        }
    }

    // Validation errors
    if (err.name === 'ValidationError') {
        error.status = 400;
        error.message = 'Validation failed';
        error.details = err.details;
    }

    // Handle different response types
    if (req.xhr || req.headers.accept?.includes('application/json')) {
        // AJAX request - return JSON
        return res.status(error.status).json({
            error: error.message,
            details: error.details
        });
    } else {
        // Regular request - render error page
        return res.status(error.status).render('error', {
            title: `Error ${error.status}`,
            message: error.message,
            user: req.user || null
        });
    }
};

// 404 handler
export const notFoundHandler = (req, res, next) => {
    const error = new Error(`Not Found - ${req.originalUrl}`);
    error.status = 404;
    next(error);
};

// Validation error handler
export const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        const error = new Error('Validation failed');
        error.status = 400;
        error.details = errors.array();
        return next(error);
    }
    next();
};

// Async error wrapper
export const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};