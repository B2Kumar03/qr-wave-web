import {
  findAll,
  findById,
  findOne,
  findWhere,
  insertOne,
  updateOne,
  countWhere,
} from '../config/database.js'
import { AppError } from '../middleware/auth.js'
import { env } from '../config/env.js'

function generateSlug(length = 6) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let slug = ''
  for (let i = 0; i < length; i++) {
    slug += chars[Math.floor(Math.random() * chars.length)]
  }
  return slug
}

// ── Analytics ──────────────────────────────────────────────

export async function dashboardAnalytics(req, res) {
  const userId = req.user.id
  const days = parseInt(req.query.days, 10) || 30
  const since = new Date()
  since.setDate(since.getDate() - days)

  const qrs = await findWhere('qr_codes', q => q.user_id === userId && q.is_active !== false)
  const qrIds = qrs.map(q => q.id)

  const allScans = await findWhere('qr_scans', s => qrIds.includes(s.qr_id))
  const periodScans = allScans.filter(s => new Date(s.scanned_at) >= since)

  const dailyMap = {}
  for (const scan of periodScans) {
    const date = scan.scanned_at.slice(0, 10)
    dailyMap[date] = (dailyMap[date] || 0) + 1
  }

  const dailyScans = Object.entries(dailyMap)
    .map(([date, scans]) => ({ date, scans }))
    .sort((a, b) => a.date.localeCompare(b.date))

  const devices = { mobile: 0, desktop: 0, other: 0 }
  for (const scan of periodScans) {
    if (scan.device_type === 'mobile') devices.mobile++
    else if (scan.device_type === 'desktop') devices.desktop++
    else devices.other++
  }

  const typeMap = {}
  for (const qr of qrs) {
    typeMap[qr.qr_type] = (typeMap[qr.qr_type] || 0) + 1
  }
  const byType = Object.entries(typeMap).map(([type, count]) => ({ type, count }))

  const topQRs = [...qrs]
    .sort((a, b) => (b.scan_count || 0) - (a.scan_count || 0))
    .slice(0, 5)
    .map(q => ({ id: q.id, label: q.label, scan_count: q.scan_count || 0, qr_type: q.qr_type }))

  res.json({
    success: true,
    data: {
      summary: {
        totalQRs: qrs.length,
        totalScans: allScans.length,
        periodScans: periodScans.length,
        dynamicQRs: qrs.filter(q => q.is_dynamic).length,
      },
      dailyScans,
      topQRs,
      devices,
      byType,
    },
  })
}

// ── Plans ──────────────────────────────────────────────────

export async function getPlans(req, res) {
  const plans = await findAll('plans')
  const active = plans
    .filter(p => p.is_active !== false)
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))

  res.json({ success: true, data: { plans: active } })
}

// ── Billing ────────────────────────────────────────────────

export async function getSubscription(req, res) {
  const subscription = req.subscription || await findOne(
    'user_subscriptions',
    s => s.user_id === req.user.id && s.status === 'active'
  )
  const plan = subscription
    ? await findById('plans', subscription.plan_id)
    : await findOne('plans', p => p.name === 'free')

  res.json({ success: true, data: { subscription, plan } })
}

export async function checkout(req, res) {
  const { planId, billingCycle = 'monthly' } = req.body
  const plan = await findById('plans', planId)
  if (!plan) throw new AppError('Plan not found', 404)

  const price = billingCycle === 'annual' ? plan.price_annual : plan.price_monthly

  if (env.stripe.secretKey) {
    // Real Stripe integration placeholder
    res.json({
      success: true,
      data: {
        url: `${env.frontendUrl}/pricing?checkout=stripe&plan=${plan.name}`,
        plan: plan.name,
        price,
      },
    })
    return
  }

  res.json({
    success: true,
    message: 'Connect Stripe keys in .env to enable real payments.',
    data: {
      url: `${env.frontendUrl}/pricing?checkout=demo&plan=${plan.name}`,
      plan: plan.name,
      price,
    },
  })
}

export async function cancelSubscription(req, res) {
  const subscription = await findOne(
    'user_subscriptions',
    s => s.user_id === req.user.id && s.status === 'active'
  )
  if (!subscription) throw new AppError('No active subscription found', 404)

  const updated = await updateOne('user_subscriptions', subscription.id, {
    cancel_at_period_end: true,
  })

  res.json({ success: true, data: { subscription: updated } })
}

// ── Settings ───────────────────────────────────────────────

export async function getSettings(req, res) {
  const settings = req.settings || await findOne('user_settings', s => s.user_id === req.user.id)
  res.json({ success: true, data: { settings } })
}

export async function updateSettings(req, res) {
  const allowed = [
    'default_fg_color', 'default_bg_color', 'default_ecl', 'default_size',
    'email_scan_alerts', 'email_marketing', 'theme', 'timezone', 'language',
  ]
  const updates = {}
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key]
  }

  let settings = await findOne('user_settings', s => s.user_id === req.user.id)
  if (!settings) {
    settings = await insertOne('user_settings', { user_id: req.user.id, ...updates })
  } else {
    settings = await updateOne('user_settings', settings.id, updates)
  }

  res.json({ success: true, data: { settings } })
}

export async function deleteAccount(req, res) {
  await updateOne('users', req.user.id, {
    is_active: false,
    email: `deleted_${req.user.id}@qrwave.app`,
    full_name: 'Deleted User',
  })

  res.json({ success: true, message: 'Account deleted successfully' })
}

// ── Short Links ────────────────────────────────────────────

export async function createLink(req, res) {
  const { targetUrl, slug, qrId, title } = req.body
  let finalSlug = slug?.toLowerCase().replace(/[^a-z0-9-]/g, '')

  if (finalSlug) {
    const existing = await findOne('short_links', l => l.slug === finalSlug && l.is_active !== false)
    if (existing) throw new AppError('Slug already taken', 409)
  } else {
    do {
      finalSlug = generateSlug(6)
    } while (await findOne('short_links', l => l.slug === finalSlug))
  }

  const link = await insertOne('short_links', {
    user_id: req.user.id,
    qr_id: qrId || null,
    slug: finalSlug,
    target_url: targetUrl,
    title: title || finalSlug,
    click_count: 0,
    is_active: true,
  })

  const shortUrl = `http://${env.shortLinkDomain}/api/r/${finalSlug}`

  res.status(201).json({ success: true, data: { link, shortUrl } })
}

export async function listLinks(req, res) {
  const links = await findWhere(
    'short_links',
    l => l.user_id === req.user.id && l.is_active !== false
  )
  res.json({ success: true, data: { links } })
}

export async function updateLink(req, res) {
  const link = await findById('short_links', req.params.id)
  if (!link || link.user_id !== req.user.id) {
    throw new AppError('Link not found', 404)
  }

  const updates = {}
  if (req.body.target_url !== undefined) updates.target_url = req.body.target_url
  if (req.body.title !== undefined) updates.title = req.body.title
  if (req.body.is_active !== undefined) updates.is_active = req.body.is_active

  const updated = await updateOne('short_links', link.id, updates)
  res.json({ success: true, data: { link: updated } })
}

export async function deleteLink(req, res) {
  const link = await findById('short_links', req.params.id)
  if (!link || link.user_id !== req.user.id) {
    throw new AppError('Link not found', 404)
  }

  await updateOne('short_links', link.id, { is_active: false })
  res.json({ success: true, message: 'Link deleted' })
}

// ── Support ────────────────────────────────────────────────

export async function createTicket(req, res) {
  const { subject, message, email, category = 'general' } = req.body
  const userEmail = req.user?.email || email
  if (!userEmail) throw new AppError('Email is required', 400)

  const ticket = await insertOne('support_tickets', {
    user_id: req.user?.id || null,
    email: userEmail,
    subject,
    category,
    status: 'open',
    priority: 'normal',
  })

  await insertOne('ticket_messages', {
    ticket_id: ticket.id,
    user_id: req.user?.id || null,
    sender_type: 'user',
    message,
    is_internal: false,
  })

  res.status(201).json({ success: true, data: { ticket } })
}

export async function listTickets(req, res) {
  const tickets = await findWhere('support_tickets', t => t.user_id === req.user.id)
  tickets.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  res.json({ success: true, data: { tickets } })
}

export async function getTicket(req, res) {
  const ticket = await findById('support_tickets', req.params.id)
  if (!ticket || ticket.user_id !== req.user.id) {
    throw new AppError('Ticket not found', 404)
  }

  const messages = await findWhere(
    'ticket_messages',
    m => m.ticket_id === ticket.id && !m.is_internal
  )
  messages.sort((a, b) => new Date(a.created_at) - new Date(b.created_at))

  res.json({ success: true, data: { ticket, messages } })
}

// ── Teams ──────────────────────────────────────────────────

export async function createTeam(req, res) {
  const { name } = req.body
  const team = await insertOne('teams', {
    name,
    owner_id: req.user.id,
    is_active: true,
  })

  await insertOne('team_members', {
    team_id: team.id,
    user_id: req.user.id,
    email: req.user.email,
    role: 'owner',
    status: 'active',
  })

  res.status(201).json({ success: true, data: { team } })
}

export async function listTeams(req, res) {
  const memberships = await findWhere(
    'team_members',
    m => m.user_id === req.user.id && m.status === 'active'
  )
  const teams = []
  for (const m of memberships) {
    const team = await findById('teams', m.team_id)
    if (team && team.is_active !== false) {
      teams.push({ ...team, role: m.role })
    }
  }
  res.json({ success: true, data: { teams } })
}

// ── Health ─────────────────────────────────────────────────

export async function health(req, res) {
  const users = await countWhere('users', () => true)
  const qr_codes = await countWhere('qr_codes', q => q.is_active !== false)
  const plans = await countWhere('plans', p => p.is_active !== false)

  res.json({
    success: true,
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    db: { users, qr_codes, plans },
  })
}
