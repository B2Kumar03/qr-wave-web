import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import {
  findOne,
  findById,
  insertOne,
  updateOne,
  deleteOne,
} from '../config/database.js'
import {
  signAccessToken,
  signRefreshToken,
  sanitizeUser,
  AppError,
} from '../middleware/auth.js'
import { env } from '../config/env.js'

const SALT_ROUNDS = 12

function dicebearAvatar(name) {
  return `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}&backgroundColor=2563EB`
}

async function createDefaultSettings(userId) {
  return insertOne('user_settings', {
    user_id: userId,
    default_fg_color: '#000000',
    default_bg_color: '#ffffff',
    default_ecl: 'H',
    default_size: 200,
    email_scan_alerts: false,
    email_marketing: true,
    theme: 'light',
    timezone: 'UTC',
    language: 'en',
  })
}

async function createDefaultSubscription(userId, planId = 'plan_free') {
  return insertOne('user_subscriptions', {
    user_id: userId,
    plan_id: planId,
    status: 'active',
    billing_cycle: 'monthly',
    cancel_at_period_end: false,
    current_period_start: new Date().toISOString(),
    current_period_end: null,
  })
}

async function storeRefreshToken(userId, token) {
  return insertOne('refresh_tokens', {
    user_id: userId,
    token,
    expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  })
}

async function buildAuthResponse(user) {
  const subscription = await findOne('user_subscriptions', s => s.user_id === user.id && s.status === 'active')
  const planRow = subscription
    ? await findById('plans', subscription.plan_id)
    : await findOne('plans', p => p.name === 'free')

  const accessToken = signAccessToken(user.id)
  const refreshToken = signRefreshToken(user.id)
  await storeRefreshToken(user.id, refreshToken)

  return {
    user: sanitizeUser(user),
    plan: planRow,
    subscription,
    accessToken,
    refreshToken,
  }
}

export async function signup(req, res) {
  const { name, email, password } = req.body
  const existing = await findOne('users', u => u.email.toLowerCase() === email.toLowerCase())
  if (existing) {
    throw new AppError('An account with this email already exists', 409)
  }

  const password_hash = await bcrypt.hash(password, SALT_ROUNDS)
  const user = await insertOne('users', {
    full_name: name,
    email: email.toLowerCase(),
    password_hash,
    avatar_url: dicebearAvatar(name),
    plan: 'free',
    is_active: true,
    is_verified: false,
    total_qr_count: 0,
    total_scans: 0,
    last_seen_at: new Date().toISOString(),
  })

  await createDefaultSettings(user.id)
  await createDefaultSubscription(user.id, 'plan_free')

  const data = await buildAuthResponse(user)
  res.status(201).json({ success: true, data })
}

export async function signin(req, res) {
  const { email, password } = req.body
  const user = await findOne('users', u => u.email.toLowerCase() === email.toLowerCase() && u.is_active !== false)
  if (!user) {
    throw new AppError('Invalid email or password', 401)
  }

  const valid = await bcrypt.compare(password, user.password_hash)
  if (!valid) {
    throw new AppError('Invalid email or password', 401)
  }

  await updateOne('users', user.id, { last_seen_at: new Date().toISOString() })
  const data = await buildAuthResponse(user)
  res.json({ success: true, data })
}

export async function googleAuth(req, res) {
  const { name, email, googleId, avatarUrl } = req.body
  let user = await findOne('users', u => u.email.toLowerCase() === email.toLowerCase())

  if (user) {
    user = await updateOne('users', user.id, {
      google_id: googleId,
      avatar_url: avatarUrl || user.avatar_url,
      last_seen_at: new Date().toISOString(),
    })
  } else {
    user = await insertOne('users', {
      full_name: name,
      email: email.toLowerCase(),
      google_id: googleId,
      avatar_url: avatarUrl || dicebearAvatar(name),
      plan: 'free',
      is_active: true,
      is_verified: true,
      total_qr_count: 0,
      total_scans: 0,
      last_seen_at: new Date().toISOString(),
    })
    await createDefaultSettings(user.id)
    await createDefaultSubscription(user.id, 'plan_free')
  }

  const data = await buildAuthResponse(user)
  res.json({ success: true, data })
}

export async function refresh(req, res) {
  const { refreshToken } = req.body
  if (!refreshToken) {
    throw new AppError('Refresh token required', 400)
  }

  let decoded
  try {
    decoded = jwt.verify(refreshToken, env.jwtRefreshSecret)
  } catch {
    throw new AppError('Invalid refresh token', 401, 'TOKEN_EXPIRED')
  }

  const stored = await findOne('refresh_tokens', t => t.token === refreshToken && t.user_id === decoded.userId)
  if (!stored) {
    throw new AppError('Refresh token not found', 401, 'TOKEN_EXPIRED')
  }

  await deleteOne('refresh_tokens', stored.id)

  const user = await findById('users', decoded.userId)
  if (!user || user.is_active === false) {
    throw new AppError('User not found', 401)
  }

  const accessToken = signAccessToken(user.id)
  const newRefreshToken = signRefreshToken(user.id)
  await storeRefreshToken(user.id, newRefreshToken)

  res.json({
    success: true,
    data: { accessToken, refreshToken: newRefreshToken },
  })
}

export async function me(req, res) {
  res.json({
    success: true,
    data: {
      user: sanitizeUser(req.user),
      plan: req.plan,
      subscription: req.subscription,
      settings: req.settings,
    },
  })
}

export async function updateProfile(req, res) {
  const updates = {}
  if (req.body.full_name) updates.full_name = req.body.full_name
  if (req.body.avatar_url) updates.avatar_url = req.body.avatar_url

  const user = await updateOne('users', req.user.id, updates)
  res.json({ success: true, data: { user: sanitizeUser(user) } })
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body
  const user = await findById('users', req.user.id)
  const valid = await bcrypt.compare(currentPassword, user.password_hash)
  if (!valid) {
    throw new AppError('Current password is incorrect', 401)
  }

  const password_hash = await bcrypt.hash(newPassword, SALT_ROUNDS)
  await updateOne('users', req.user.id, { password_hash })
  res.json({ success: true, message: 'Password updated successfully' })
}

export async function signout(req, res) {
  const { refreshToken } = req.body
  if (refreshToken) {
    const stored = await findOne('refresh_tokens', t => t.token === refreshToken)
    if (stored) await deleteOne('refresh_tokens', stored.id)
  }
  res.json({ success: true, message: 'Signed out successfully' })
}
