import bcrypt from 'bcryptjs'
import QRCode from 'qrcode'
import { initDb, findAll, findOne, insertOne, countWhere, updateOne } from '../config/database.js'

const PLANS = [
  {
    id: 'plan_free',
    name: 'free',
    display_name: 'Free',
    price_monthly: 0,
    price_annual: 0,
    max_qr_codes: 5,
    max_history: 5,
    max_team_members: 1,
    has_analytics: false,
    has_dynamic_qr: false,
    has_logo_embed: false,
    has_bulk_export: false,
    has_api_access: false,
    has_short_links: false,
    is_active: true,
    sort_order: 1,
  },
  {
    id: 'plan_pro',
    name: 'pro',
    display_name: 'Pro',
    price_monthly: 9,
    price_annual: 84,
    max_qr_codes: null,
    max_history: null,
    max_team_members: 1,
    has_analytics: true,
    has_dynamic_qr: true,
    has_logo_embed: true,
    has_bulk_export: false,
    has_api_access: false,
    has_short_links: true,
    is_active: true,
    sort_order: 2,
  },
  {
    id: 'plan_business',
    name: 'business',
    display_name: 'Business',
    price_monthly: 29,
    price_annual: 276,
    max_qr_codes: null,
    max_history: null,
    max_team_members: 10,
    has_analytics: true,
    has_dynamic_qr: true,
    has_logo_embed: true,
    has_bulk_export: true,
    has_api_access: true,
    has_short_links: true,
    is_active: true,
    sort_order: 3,
  },
]

const SAMPLE_QRS = [
  {
    qr_type: 'url',
    label: 'Portfolio Website',
    data: 'https://qrwave.app',
    fg_color: '#1A56FF',
    bg_color: '#ffffff',
  },
  {
    qr_type: 'text',
    label: 'Welcome Message',
    data: 'Welcome to QR Wave! Scan to explore.',
    fg_color: '#000000',
    bg_color: '#F0FDF4',
  },
  {
    qr_type: 'email',
    label: 'Contact Email',
    data: 'mailto:hello@qrwave.app?subject=Hello',
    fg_color: '#7C3AED',
    bg_color: '#ffffff',
  },
  {
    qr_type: 'wifi',
    label: 'Office Wi-Fi',
    data: 'WIFI:T:WPA;S:QRWave-Guest;P:Welcome2025;H:false;;',
    fg_color: '#0369A1',
    bg_color: '#E0F2FE',
  },
  {
    qr_type: 'vcard',
    label: 'Demo Contact',
    data: 'BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Demo User\r\nTEL:+919876543210\r\nEMAIL:demo@qrwave.app\r\nORG:QR Wave\r\nEND:VCARD',
    fg_color: '#15803D',
    bg_color: '#ffffff',
  },
]

async function seed() {
  await initDb()

  // Seed plans
  const existingPlans = await findAll('plans')
  if (existingPlans.length === 0) {
    for (const plan of PLANS) {
      await insertOne('plans', plan)
    }
    console.log(`✓ Seeded ${PLANS.length} plans`)
  } else {
    console.log(`• Plans already exist (${existingPlans.length})`)
  }

  // Seed demo user
  const demoEmail = 'demo@qrwave.app'
  let demoUser = await findOne('users', u => u.email === demoEmail)

  if (!demoUser) {
    const password_hash = await bcrypt.hash('Demo@1234', 12)
    demoUser = await insertOne('users', {
      full_name: 'Demo User',
      email: demoEmail,
      password_hash,
      avatar_url: 'https://api.dicebear.com/7.x/initials/svg?seed=Demo+User&backgroundColor=2563EB',
      plan: 'pro',
      is_active: true,
      is_verified: true,
      total_qr_count: 0,
      total_scans: 0,
      last_seen_at: new Date().toISOString(),
    })

    await insertOne('user_settings', {
      user_id: demoUser.id,
      default_fg_color: '#000000',
      default_bg_color: '#ffffff',
      default_ecl: 'H',
      default_size: 200,
      email_scan_alerts: true,
      email_marketing: false,
      theme: 'light',
      timezone: 'UTC',
      language: 'en',
    })

    await insertOne('user_subscriptions', {
      user_id: demoUser.id,
      plan_id: 'plan_pro',
      status: 'active',
      billing_cycle: 'monthly',
      cancel_at_period_end: false,
      current_period_start: new Date().toISOString(),
      current_period_end: null,
    })

    console.log('✓ Created demo user: demo@qrwave.app / Demo@1234')

    // Create sample QR codes
    let firstQrId = null
    for (const sample of SAMPLE_QRS) {
      const file_url = await QRCode.toDataURL(sample.data, {
        width: 200,
        margin: 2,
        color: { dark: sample.fg_color, light: sample.bg_color },
        errorCorrectionLevel: 'H',
      })

      const qr = await insertOne('qr_codes', {
        user_id: demoUser.id,
        ...sample,
        size_px: 200,
        ecl: 'H',
        margin: 2,
        is_dynamic: false,
        file_url,
        scan_count: 0,
        is_active: true,
      })

      if (!firstQrId) firstQrId = qr.id
    }

    await updateOne('users', demoUser.id, { total_qr_count: SAMPLE_QRS.length })

    console.log(`✓ Created ${SAMPLE_QRS.length} sample QR codes`)

    // Create sample scans for first QR over last 14 days
    const devices = ['mobile', 'desktop']
    const countries = ['IN', 'US', 'GB', 'DE', 'IN']
    for (let day = 13; day >= 0; day--) {
      const scansToday = Math.floor(Math.random() * 3) + 1
      for (let s = 0; s < scansToday; s++) {
        const scannedAt = new Date()
        scannedAt.setDate(scannedAt.getDate() - day)
        scannedAt.setHours(Math.floor(Math.random() * 24))

        await insertOne('qr_scans', {
          qr_id: firstQrId,
          user_id: demoUser.id,
          ip_address: `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
          user_agent: 'Mozilla/5.0 (seed)',
          device_type: devices[Math.floor(Math.random() * devices.length)],
          os: 'Windows',
          browser: 'Chrome',
          country: countries[Math.floor(Math.random() * countries.length)],
          scanned_at: scannedAt.toISOString(),
        })
      }
    }

    const scanCount = await countWhere('qr_scans', sc => sc.qr_id === firstQrId)
    await updateOne('qr_codes', firstQrId, { scan_count: scanCount })
    await updateOne('users', demoUser.id, { total_scans: scanCount })

    console.log(`✓ Created ${scanCount} sample scans`)
  } else {
    console.log('• Demo user already exists')
  }

  const users = await countWhere('users', () => true)
  const qrs = await countWhere('qr_codes', () => true)
  const plans = await countWhere('plans', () => true)

  console.log('')
  console.log('Database summary:')
  console.log(`  Users:    ${users}`)
  console.log(`  QR codes: ${qrs}`)
  console.log(`  Plans:    ${plans}`)
  console.log('')
  console.log('Seed complete.')
  process.exit(0)
}

seed().catch(err => {
  console.error('Seed failed:', err)
  process.exit(1)
})
