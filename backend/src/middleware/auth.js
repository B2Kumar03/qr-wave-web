import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { findOne, findById } from '../config/database.js'

export class AppError extends Error {
  constructor(message, statusCode = 500, code = null) {
    super(message)
    this.statusCode = statusCode
    this.code = code
  }
}

function extractToken(req) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) return null
  return header.slice(7)
}

async function loadUserWithPlan(userId) {
  const user = await findById('users', userId)
  if (!user || user.is_active === false) return null

  const subscription = await findOne('user_subscriptions', s => s.user_id === userId && s.status === 'active')
  const plan = subscription
    ? await findById('plans', subscription.plan_id)
    : await findOne('plans', p => p.name === 'free')

  const settings = await findOne('user_settings', s => s.user_id === userId)

  return { user, subscription, plan, settings }
}

export async function authenticate(req, res, next) {
  try {
    const token = extractToken(req)
    if (!token) {
      return res.status(401).json({ success: false, message: 'Authentication required', code: 'UNAUTHORIZED' })
    }

    let decoded
    try {
      decoded = jwt.verify(token, env.jwtSecret)
    } catch (err) {
      const code = err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN'
      return res.status(401).json({ success: false, message: 'Invalid or expired token', code })
    }

    const loaded = await loadUserWithPlan(decoded.userId || decoded.sub)
    if (!loaded) {
      return res.status(401).json({ success: false, message: 'User not found', code: 'UNAUTHORIZED' })
    }

    req.user = loaded.user
    req.subscription = loaded.subscription
    req.plan = loaded.plan
    req.settings = loaded.settings
    next()
  } catch (err) {
    next(err)
  }
}

export async function optionalAuth(req, res, next) {
  try {
    const token = extractToken(req)
    if (!token) return next()

    try {
      const decoded = jwt.verify(token, env.jwtSecret)
      const loaded = await loadUserWithPlan(decoded.userId || decoded.sub)
      if (loaded) {
        req.user = loaded.user
        req.subscription = loaded.subscription
        req.plan = loaded.plan
        req.settings = loaded.settings
      }
    } catch {
      // ignore invalid optional token
    }
    next()
  } catch (err) {
    next(err)
  }
}

export function requirePlan(...plans) {
  return (req, res, next) => {
    const planName = req.plan?.name || 'free'
    if (!plans.includes(planName)) {
      return res.status(403).json({
        success: false,
        message: `This action requires ${plans.join(' or ')} plan`,
        code: 'PLAN_REQUIRED',
      })
    }
    next()
  }
}

export function checkFeature(featureKey) {
  return (req, res, next) => {
    if (!req.plan?.[featureKey]) {
      return res.status(403).json({
        success: false,
        message: 'This feature requires a higher plan',
        code: 'FEATURE_LOCKED',
      })
    }
    next()
  }
}

export function signAccessToken(userId) {
  return jwt.sign({ userId, sub: userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn })
}

export function signRefreshToken(userId) {
  return jwt.sign({ userId, sub: userId, type: 'refresh' }, env.jwtRefreshSecret, {
    expiresIn: env.jwtRefreshExpiresIn,
  })
}

export function sanitizeUser(user) {
  if (!user) return null
  const { password_hash, password, ...safe } = user
  return safe
}

export async function getUserPlan(userId) {
  const subscription = await findOne('user_subscriptions', s => s.user_id === userId && s.status === 'active')
  if (subscription) {
    return findById('plans', subscription.plan_id)
  }
  return findOne('plans', p => p.name === 'free')
}
