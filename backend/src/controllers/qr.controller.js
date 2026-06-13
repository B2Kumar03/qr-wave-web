import QRCode from 'qrcode'
import UAParser from 'ua-parser-js'
import {
  findById,
  findOne,
  findWhere,
  insertOne,
  updateOne,
  countWhere,
} from '../config/database.js'
import { AppError } from '../middleware/auth.js'
import { env } from '../config/env.js'

async function generateQrPng(data, { fg_color, bg_color, size_px, ecl, margin }) {
  return QRCode.toDataURL(data, {
    width: size_px || 200,
    margin: margin ?? 2,
    color: { dark: fg_color || '#000000', light: bg_color || '#ffffff' },
    errorCorrectionLevel: ecl || 'H',
  })
}

function generateSlug(length = 6) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let slug = ''
  for (let i = 0; i < length; i++) {
    slug += chars[Math.floor(Math.random() * chars.length)]
  }
  return slug
}

export async function createQr(req, res) {
  const userId = req.user.id
  const {
    qr_type,
    label,
    data,
    fg_color = '#000000',
    bg_color = '#ffffff',
    size_px = 200,
    ecl = 'H',
    margin = 2,
    is_dynamic = false,
  } = req.body

  const plan = req.plan
  const activeCount = await countWhere(
    'qr_codes',
    q => q.user_id === userId && q.is_active !== false
  )

  if (plan.max_qr_codes !== null && activeCount >= plan.max_qr_codes) {
    return res.status(403).json({
      success: false,
      message: `Free plan allows up to ${plan.max_qr_codes} QR codes`,
      code: 'QR_LIMIT_REACHED',
      limit: plan.max_qr_codes,
    })
  }

  if (is_dynamic && !plan.has_dynamic_qr) {
    return res.status(403).json({
      success: false,
      message: 'Dynamic QR requires Pro plan or higher',
      code: 'FEATURE_LOCKED',
    })
  }

  const file_url = await generateQrPng(data, { fg_color, bg_color, size_px, ecl, margin })

  const qr = await insertOne('qr_codes', {
    user_id: userId,
    qr_type,
    label: label || data.slice(0, 80),
    data,
    fg_color,
    bg_color,
    size_px,
    ecl,
    margin,
    is_dynamic,
    file_url,
    scan_count: 0,
    is_active: true,
  })

  let redirect = null
  let shortLink = null

  if (is_dynamic) {
    const slug = generateSlug(8)
    redirect = await insertOne('qr_redirects', {
      qr_id: qr.id,
      user_id: userId,
      target_url: data,
      redirect_history: [],
      is_active: true,
    })

    shortLink = await insertOne('short_links', {
      user_id: userId,
      qr_id: qr.id,
      slug,
      target_url: data,
      title: label || 'Dynamic QR',
      click_count: 0,
      is_active: true,
    })
  }

  await updateOne('users', userId, {
    total_qr_count: (req.user.total_qr_count || 0) + 1,
  })

  res.status(201).json({
    success: true,
    data: { qr, redirect, shortLink },
  })
}

export async function listQr(req, res) {
  const userId = req.user.id
  const { type, search, page = 1, limit = 20, sort = 'newest' } = req.query

  let qrs = await findWhere('qr_codes', q => q.user_id === userId && q.is_active !== false)

  if (type) qrs = qrs.filter(q => q.qr_type === type)
  if (search) {
    const s = search.toLowerCase()
    qrs = qrs.filter(q =>
      q.label?.toLowerCase().includes(s) || q.data?.toLowerCase().includes(s)
    )
  }

  qrs.sort((a, b) => {
    if (sort === 'scans') return (b.scan_count || 0) - (a.scan_count || 0)
    if (sort === 'oldest') return new Date(a.created_at) - new Date(b.created_at)
    return new Date(b.created_at) - new Date(a.created_at)
  })

  const total = qrs.length
  const pageNum = Math.max(1, parseInt(page, 10))
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)))
  const offset = (pageNum - 1) * limitNum
  const paginated = qrs.slice(offset, offset + limitNum)

  res.json({
    success: true,
    data: {
      qrs: paginated,
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum) || 1,
    },
  })
}

export async function getQr(req, res) {
  const qr = await findById('qr_codes', req.params.id)
  if (!qr || qr.user_id !== req.user.id || qr.is_active === false) {
    throw new AppError('QR code not found', 404)
  }

  const redirect = qr.is_dynamic
    ? await findOne('qr_redirects', r => r.qr_id === qr.id && r.is_active !== false)
    : null

  const scans = await findWhere('qr_scans', s => s.qr_id === qr.id)
  const mobile = scans.filter(s => s.device_type === 'mobile').length
  const desktop = scans.filter(s => s.device_type === 'desktop').length

  res.json({
    success: true,
    data: {
      qr,
      redirect,
      analytics: {
        totalScans: qr.scan_count || scans.length,
        mobile,
        desktop,
      },
    },
  })
}

export async function updateQr(req, res) {
  const qr = await findById('qr_codes', req.params.id)
  if (!qr || qr.user_id !== req.user.id || qr.is_active === false) {
    throw new AppError('QR code not found', 404)
  }

  const allowed = ['label', 'fg_color', 'bg_color', 'size_px', 'ecl', 'margin', 'data']
  const updates = {}
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key]
  }

  if (updates.data && qr.is_dynamic) {
    const redirect = await findOne('qr_redirects', r => r.qr_id === qr.id)
    if (redirect) {
      const history = [...(redirect.redirect_history || []), redirect.target_url]
      await updateOne('qr_redirects', redirect.id, {
        target_url: updates.data,
        redirect_history: history,
      })
      const shortLink = await findOne('short_links', l => l.qr_id === qr.id)
      if (shortLink) {
        await updateOne('short_links', shortLink.id, { target_url: updates.data })
      }
    }
  }

  const merged = { ...qr, ...updates }
  updates.file_url = await generateQrPng(merged.data, {
    fg_color: merged.fg_color,
    bg_color: merged.bg_color,
    size_px: merged.size_px,
    ecl: merged.ecl,
    margin: merged.margin,
  })

  const updated = await updateOne('qr_codes', qr.id, updates)
  res.json({ success: true, data: { qr: updated } })
}

export async function deleteQr(req, res) {
  const qr = await findById('qr_codes', req.params.id)
  if (!qr || qr.user_id !== req.user.id) {
    throw new AppError('QR code not found', 404)
  }

  await updateOne('qr_codes', qr.id, { is_active: false })
  res.json({ success: true, message: 'QR code deleted' })
}

export async function qrAnalytics(req, res) {
  const qr = await findById('qr_codes', req.params.id)
  if (!qr || qr.user_id !== req.user.id) {
    throw new AppError('QR code not found', 404)
  }

  const days = parseInt(req.query.days, 10) || 30
  const since = new Date()
  since.setDate(since.getDate() - days)

  const scans = await findWhere('qr_scans', s => {
    if (s.qr_id !== qr.id) return false
    return new Date(s.scanned_at) >= since
  })

  const allScans = await findWhere('qr_scans', s => s.qr_id === qr.id)
  const uniqueIps = new Set(scans.map(s => s.ip_address).filter(Boolean))

  const dailyMap = {}
  for (const scan of scans) {
    const date = scan.scanned_at.slice(0, 10)
    dailyMap[date] = (dailyMap[date] || 0) + 1
  }

  const daily = Object.entries(dailyMap)
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date))

  const devices = { mobile: 0, desktop: 0 }
  const countryMap = {}
  for (const scan of scans) {
    if (scan.device_type === 'mobile') devices.mobile++
    else if (scan.device_type === 'desktop') devices.desktop++
    if (scan.country) {
      countryMap[scan.country] = (countryMap[scan.country] || 0) + 1
    }
  }

  const countries = Object.entries(countryMap)
    .map(([country, count]) => ({ country, count }))
    .sort((a, b) => b.count - a.count)

  res.json({
    success: true,
    data: {
      summary: {
        total: allScans.length,
        period: scans.length,
        unique: uniqueIps.size,
      },
      daily,
      devices,
      countries,
    },
  })
}

export async function generatePngPublic(req, res) {
  const { data, fg_color, bg_color, size, ecl, margin } = req.body
  if (!data) {
    throw new AppError('data field is required', 400)
  }

  const buffer = await QRCode.toBuffer(data, {
    width: size || 200,
    margin: margin ?? 2,
    color: { dark: fg_color || '#000000', light: bg_color || '#ffffff' },
    errorCorrectionLevel: ecl || 'H',
  })

  res.set('Content-Type', 'image/png')
  res.send(buffer)
}

export async function bulkGenerate(req, res) {
  const { items } = req.body
  if (!Array.isArray(items) || items.length === 0) {
    throw new AppError('items array is required', 400)
  }
  if (items.length > 100) {
    throw new AppError('Maximum 100 items per bulk request', 400)
  }

  const results = []
  for (const item of items) {
    const dataUrl = await generateQrPng(item.data, {
      fg_color: item.fg_color || '#000000',
      bg_color: item.bg_color || '#ffffff',
      size_px: item.size_px || 200,
      ecl: item.ecl || 'M',
      margin: item.margin ?? 2,
    })
    results.push({
      label: item.label || item.data,
      data: item.data,
      type: item.type || 'url',
      dataUrl,
    })
  }

  res.json({ success: true, data: { items: results } })
}

export async function handleRedirect(req, res) {
  const { slug } = req.params
  const link = await findOne('short_links', l => l.slug === slug && l.is_active !== false)

  if (!link) {
    return res.status(404).send(`
      <!DOCTYPE html><html><head><title>Not Found</title></head>
      <body style="font-family:sans-serif;text-align:center;padding:60px">
        <h1>Link not found</h1><p>This QR link is invalid or has expired.</p>
      </body></html>
    `)
  }

  const parser = new UAParser(req.headers['user-agent'])
  const ua = parser.getResult()
  const deviceType = ua.device.type === 'mobile' || ua.device.type === 'tablet'
    ? 'mobile'
    : 'desktop'

  await insertOne('qr_scans', {
    qr_id: link.qr_id || null,
    short_link_id: link.id,
    user_id: link.user_id,
    ip_address: req.ip || req.headers['x-forwarded-for'] || 'unknown',
    user_agent: req.headers['user-agent'] || '',
    device_type: deviceType,
    os: ua.os.name || 'unknown',
    browser: ua.browser.name || 'unknown',
    country: req.headers['cf-ipcountry'] || null,
    scanned_at: new Date().toISOString(),
  })

  await updateOne('short_links', link.id, {
    click_count: (link.click_count || 0) + 1,
  })

  if (link.qr_id) {
    const qr = await findById('qr_codes', link.qr_id)
    if (qr) {
      await updateOne('qr_codes', qr.id, {
        scan_count: (qr.scan_count || 0) + 1,
      })
    }
  }

  res.redirect(301, link.target_url)
}
