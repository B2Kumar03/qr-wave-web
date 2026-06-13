import { Router } from 'express'
import { body, param, query } from 'express-validator'
import { asyncHandler, validate } from '../middleware/errorHandler.js'
import { authenticate, optionalAuth, checkFeature } from '../middleware/auth.js'

import * as auth from '../controllers/auth.controller.js'
import * as qr from '../controllers/qr.controller.js'
import * as misc from '../controllers/misc.controller.js'

const router = Router()

// ── Auth ───────────────────────────────────────────────────
router.post(
  '/auth/signup',
  [
    body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ],
  validate,
  asyncHandler(auth.signup)
)

router.post(
  '/auth/signin',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty(),
  ],
  validate,
  asyncHandler(auth.signin)
)

router.post(
  '/auth/google',
  [
    body('name').trim().notEmpty(),
    body('email').isEmail().normalizeEmail(),
    body('googleId').notEmpty(),
  ],
  validate,
  asyncHandler(auth.googleAuth)
)

router.post(
  '/auth/refresh',
  body('refreshToken').notEmpty(),
  validate,
  asyncHandler(auth.refresh)
)

router.post('/auth/signout', asyncHandler(auth.signout))

router.get('/auth/me', authenticate, asyncHandler(auth.me))

router.patch(
  '/auth/profile',
  authenticate,
  [
    body('full_name').optional().trim().isLength({ min: 2 }),
    body('avatar_url').optional().isURL(),
  ],
  validate,
  asyncHandler(auth.updateProfile)
)

router.post(
  '/auth/password',
  authenticate,
  [
    body('currentPassword').notEmpty(),
    body('newPassword').isLength({ min: 6 }),
  ],
  validate,
  asyncHandler(auth.changePassword)
)

// ── QR Codes ───────────────────────────────────────────────
router.post(
  '/qr',
  authenticate,
  [
    body('qr_type').notEmpty(),
    body('data').notEmpty(),
    body('label').optional().trim(),
    body('fg_color').optional().matches(/^#[0-9A-Fa-f]{6}$/),
    body('bg_color').optional().matches(/^#[0-9A-Fa-f]{6}$/),
    body('size_px').optional().isInt({ min: 100, max: 1024 }),
    body('ecl').optional().isIn(['L', 'M', 'Q', 'H']),
    body('margin').optional().isInt({ min: 0, max: 10 }),
    body('is_dynamic').optional().isBoolean(),
  ],
  validate,
  asyncHandler(qr.createQr)
)

router.get(
  '/qr',
  authenticate,
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('sort').optional().isIn(['newest', 'oldest', 'scans']),
  ],
  validate,
  asyncHandler(qr.listQr)
)

router.get('/qr/:id', authenticate, asyncHandler(qr.getQr))

router.patch(
  '/qr/:id',
  authenticate,
  [
    body('label').optional().trim(),
    body('data').optional().notEmpty(),
    body('fg_color').optional().matches(/^#[0-9A-Fa-f]{6}$/),
    body('bg_color').optional().matches(/^#[0-9A-Fa-f]{6}$/),
    body('size_px').optional().isInt({ min: 100, max: 1024 }),
    body('ecl').optional().isIn(['L', 'M', 'Q', 'H']),
    body('margin').optional().isInt({ min: 0, max: 10 }),
  ],
  validate,
  asyncHandler(qr.updateQr)
)

router.delete('/qr/:id', authenticate, asyncHandler(qr.deleteQr))

router.get(
  '/qr/:id/analytics',
  authenticate,
  query('days').optional().isInt({ min: 1, max: 365 }),
  validate,
  asyncHandler(qr.qrAnalytics)
)

router.post(
  '/qr/generate/png',
  [
    body('data').notEmpty(),
    body('fg_color').optional().matches(/^#[0-9A-Fa-f]{6}$/),
    body('bg_color').optional().matches(/^#[0-9A-Fa-f]{6}$/),
    body('size').optional().isInt({ min: 100, max: 1024 }),
    body('ecl').optional().isIn(['L', 'M', 'Q', 'H']),
    body('margin').optional().isInt({ min: 0, max: 10 }),
  ],
  validate,
  asyncHandler(qr.generatePngPublic)
)

router.post(
  '/qr/bulk',
  authenticate,
  checkFeature('has_bulk_export'),
  [
    body('items').isArray({ min: 1, max: 100 }),
    body('items.*.data').notEmpty(),
  ],
  validate,
  asyncHandler(qr.bulkGenerate)
)

// ── Analytics ──────────────────────────────────────────────
router.get(
  '/analytics/dashboard',
  authenticate,
  query('days').optional().isInt({ min: 1, max: 365 }),
  validate,
  asyncHandler(misc.dashboardAnalytics)
)

// ── Plans ──────────────────────────────────────────────────
router.get('/plans', asyncHandler(misc.getPlans))

// ── Billing ────────────────────────────────────────────────
router.get('/billing/subscription', authenticate, asyncHandler(misc.getSubscription))

router.post(
  '/billing/checkout',
  authenticate,
  [
    body('planId').notEmpty(),
    body('billingCycle').optional().isIn(['monthly', 'annual']),
  ],
  validate,
  asyncHandler(misc.checkout)
)

router.post('/billing/cancel', authenticate, asyncHandler(misc.cancelSubscription))

// ── Settings ───────────────────────────────────────────────
router.get('/settings', authenticate, asyncHandler(misc.getSettings))

router.patch('/settings', authenticate, asyncHandler(misc.updateSettings))

router.delete('/account', authenticate, asyncHandler(misc.deleteAccount))

// ── Short Links ────────────────────────────────────────────
router.post(
  '/links',
  authenticate,
  checkFeature('has_short_links'),
  [
    body('targetUrl').isURL(),
    body('slug').optional().trim(),
    body('title').optional().trim(),
  ],
  validate,
  asyncHandler(misc.createLink)
)

router.get('/links', authenticate, asyncHandler(misc.listLinks))

router.patch('/links/:id', authenticate, asyncHandler(misc.updateLink))

router.delete('/links/:id', authenticate, asyncHandler(misc.deleteLink))

// ── Support ────────────────────────────────────────────────
router.post(
  '/support/tickets',
  optionalAuth,
  [
    body('subject').trim().notEmpty(),
    body('message').trim().notEmpty(),
    body('email').optional().isEmail(),
    body('category').optional().trim(),
  ],
  validate,
  asyncHandler(misc.createTicket)
)

router.get('/support/tickets', authenticate, asyncHandler(misc.listTickets))

router.get('/support/tickets/:id', authenticate, asyncHandler(misc.getTicket))

// ── Teams ──────────────────────────────────────────────────
router.post(
  '/teams',
  authenticate,
  body('name').trim().isLength({ min: 2 }),
  validate,
  asyncHandler(misc.createTeam)
)

router.get('/teams', authenticate, asyncHandler(misc.listTeams))

// ── Redirect (QR scan handler) ─────────────────────────────
router.get('/r/:slug', asyncHandler(qr.handleRedirect))

// ── Health ─────────────────────────────────────────────────
router.get('/health', asyncHandler(misc.health))

export default router
