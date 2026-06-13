import { validationResult } from 'express-validator'

export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next)

export function validate(req, res, next) {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array(),
    })
  }
  next()
}

export function notFound(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  })
}

export function errorHandler(err, req, res, _next) {
  console.error('[error]', err)

  if (err.name === 'ValidationError') {
    return res.status(422).json({ success: false, message: err.message })
  }

  const statusCode = err.statusCode || 500
  const code = err.code || undefined

  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal server error',
    ...(code && { code }),
  })
}
