import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import QRCode from 'qrcode'
import JSZip from 'jszip'
import { jsPDF } from 'jspdf'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Icon } from '../components/Icon'
import { canAccess, getUserPlan, requiredPlanLabel } from '../utils/plans'
import './Editor.css'

const UNLOCK_ALL_FEATURES = true
const API_KEY_STORAGE = 'qrwave_api_key'
const MAX_LOGO_BYTES = 512 * 1024

const SIZES = [{ l: 'S', v: 160 }, { l: 'M', v: 200 }, { l: 'L', v: 260 }, { l: 'XL', v: 320 }]
const PRESETS = [
  { name: 'Classic', fg: '#000000', bg: '#ffffff' },
  { name: 'Ocean', fg: '#0369A1', bg: '#E0F2FE' },
  { name: 'Forest', fg: '#15803D', bg: '#F0FDF4' },
  { name: 'Sunset', fg: '#9A3412', bg: '#FFF7ED' },
  { name: 'Night', fg: '#7C3AED', bg: '#1E1B4B' },
  { name: 'Rose', fg: '#9F1239', bg: '#FFF1F2' },
]

const QR_TYPE_IDS = ['url', 'text', 'email', 'phone', 'wifi', 'vcard']

const QR_TYPES = {
  url: { label: 'URL / Link', icon: 'link', placeholder: 'https://example.com', plan: 'free' },
  text: { label: 'Plain Text', icon: 'type', placeholder: 'Enter any text...', plan: 'free' },
  email: { label: 'Email', icon: 'mail', placeholder: 'user@example.com', plan: 'pro' },
  phone: { label: 'Phone', icon: 'phone', placeholder: '+91 9876543210', plan: 'pro' },
  wifi: { label: 'Wi-Fi', icon: 'wifi', placeholder: 'Network name (SSID)', plan: 'pro' },
  vcard: { label: 'Contact Card', icon: 'user', placeholder: 'Full name', plan: 'pro' },
}

const SIDEBAR = [
  {
    title: 'Create QR',
    items: [
      { id: 'url', label: 'URL / Link', icon: 'link', plan: 'free', panel: 'content' },
      { id: 'text', label: 'Plain Text', icon: 'type', plan: 'free', panel: 'content' },
      { id: 'email', label: 'Email', icon: 'mail', plan: 'pro', panel: 'content' },
      { id: 'phone', label: 'Phone', icon: 'phone', plan: 'pro', panel: 'content' },
      { id: 'wifi', label: 'Wi-Fi', icon: 'wifi', plan: 'pro', panel: 'content' },
      { id: 'vcard', label: 'Contact Card', icon: 'user', plan: 'pro', panel: 'content' },
    ],
  },
  {
    title: 'Design',
    items: [
      { id: 'style', label: 'Colours & Style', icon: 'palette', plan: 'free', panel: 'style' },
      { id: 'logo', label: 'Logo Embed', icon: 'image', plan: 'pro', panel: 'logo' },
    ],
  },
  {
    title: 'Pro',
    items: [
      { id: 'dynamic', label: 'Dynamic QR', icon: 'refresh', plan: 'pro', panel: 'dynamic' },
      { id: 'analytics', label: 'Scan Analytics', icon: 'bar-chart', plan: 'pro', panel: 'analytics' },
      { id: 'shortlink', label: 'Branded Short Link', icon: 'globe', plan: 'pro', panel: 'shortlink' },
      { id: 'templates', label: 'Print Templates', icon: 'printer', plan: 'pro', panel: 'templates' },
    ],
  },
  {
    title: 'Business',
    items: [
      { id: 'bulk', label: 'Bulk CSV Generator', icon: 'spreadsheet', plan: 'business', panel: 'bulk' },
      { id: 'team', label: 'Team Workspace', icon: 'users', plan: 'business', panel: 'team' },
      { id: 'api', label: 'API Access', icon: 'code', plan: 'business', panel: 'api' },
    ],
  },
  {
    title: 'Export & Library',
    items: [
      { id: 'export', label: 'Download PNG', icon: 'download', plan: 'free', panel: 'export' },
      { id: 'history', label: 'QR History', icon: 'history', plan: 'free', panel: 'history' },
      { id: 'extension', label: 'Chrome Extension', icon: 'plug', plan: 'free', panel: 'extension' },
    ],
  },
]

const UPGRADE_COPY = {
  pro: {
    title: 'Upgrade to Pro',
    desc: 'Unlock all QR types, dynamic codes, logo embed, analytics, print templates, and branded short links.',
    price: '$9/mo',
  },
  business: {
    title: 'Upgrade to Business',
    desc: 'Everything in Pro plus bulk CSV generator, team workspace, scan alerts, and API access.',
    price: '$29/mo',
  },
}

const PRINT_TEMPLATES = [
  { name: 'Business Card', size: '3.5 × 2 in', w: 89, h: 51, qrSize: 28 },
  { name: 'Flyer A5', size: '148 × 210 mm', w: 148, h: 210, qrSize: 55 },
  { name: 'Menu Insert', size: '4 × 6 in', w: 102, h: 152, qrSize: 45 },
  { name: 'Event Badge', size: '3 × 4 in', w: 76, h: 102, qrSize: 38 },
]

const SHORT_LINK_DOMAINS = {
  default: 'qrwave.app/r/',
  branded: 'go.qrwave.app/',
}

function editorCanAccess(userPlan, requiredPlan) {
  return UNLOCK_ALL_FEATURES || canAccess(userPlan, requiredPlan)
}

function getOrCreateApiKey() {
  let key = localStorage.getItem(API_KEY_STORAGE)
  if (!key) {
    key = `qrw_live_${crypto.randomUUID().replace(/-/g, '').slice(0, 24)}`
    localStorage.setItem(API_KEY_STORAGE, key)
  }
  return key
}

function maskApiKey(key) {
  if (!key || key.length < 12) return 'qrw_live_••••••••••••••••'
  return `${key.slice(0, 12)}${'•'.repeat(Math.min(key.length - 12, 16))}`
}

function parseCsvUrls(text) {
  const lines = text.trim().split(/\r?\n/).filter(Boolean)
  if (!lines.length) return []
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, '').toLowerCase())
  const urlIdx = headers.findIndex(h => h === 'url' || h === 'link' || h === 'href')
  if (urlIdx === -1) return []
  return lines.slice(1).map(line => {
    const cols = line.match(/(".*?"|[^",]+)(?=\s*,|\s*$)/g) || line.split(',')
    const val = cols[urlIdx]?.trim().replace(/^"|"$/g, '')
    return val
  }).filter(Boolean)
}

function slugifyFilename(str) {
  return (str || 'qr').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 40) || 'qr'
}

function drawLogoOnCanvas(ctx, canvasSize, logoImg, bgColor, scale = 0.22) {
  const logoSize = canvasSize * scale
  const x = (canvasSize - logoSize) / 2
  const y = (canvasSize - logoSize) / 2
  const pad = logoSize * 0.14
  ctx.fillStyle = bgColor
  ctx.fillRect(x - pad, y - pad, logoSize + pad * 2, logoSize + pad * 2)
  ctx.drawImage(logoImg, x, y, logoSize, logoSize)
}

async function generateQrDataUrl(data, { width, margin, fg, bg, ecl }) {
  return QRCode.toDataURL(data, {
    width,
    margin,
    color: { dark: fg, light: bg },
    errorCorrectionLevel: ecl,
  })
}

async function exportTemplatePdf(template, qrDataUrl, label) {
  const doc = new jsPDF({ unit: 'mm', format: [template.w, template.h], orientation: template.w > template.h ? 'landscape' : 'portrait' })
  const qrX = (template.w - template.qrSize) / 2
  const qrY = template.h > template.qrSize + 20 ? 12 : (template.h - template.qrSize) / 2
  doc.setFontSize(9)
  doc.setTextColor(100)
  if (label) {
    doc.text(label.slice(0, 48), template.w / 2, 8, { align: 'center' })
  }
  doc.addImage(qrDataUrl, 'PNG', qrX, qrY, template.qrSize, template.qrSize)
  doc.setFontSize(7)
  doc.text('Generated with QR Wave', template.w / 2, template.h - 4, { align: 'center' })
  doc.save(`qrwave-${template.name.toLowerCase().replace(/\s+/g, '-')}.pdf`)
}

function buildQRData(type, fields, dynamicEnabled, shortSlug, useBrandedDomain = false) {
  let data
  switch (type) {
    case 'url': data = fields.main || 'https://example.com'; break
    case 'text': data = fields.main || 'Hello world'; break
    case 'email':
      data = `mailto:${fields.main || ''}${fields.subject ? '?subject=' + encodeURIComponent(fields.subject) : ''}`
      break
    case 'phone': data = `tel:${(fields.main || '').replace(/\s/g, '')}`; break
    case 'wifi': data = `WIFI:T:WPA;S:${fields.main || ''};P:${fields.password || ''};H:false;;`; break
    case 'vcard':
      data = `BEGIN:VCARD\r\nVERSION:3.0\r\nFN:${fields.main || ''}\r\nTEL:${fields.phone || ''}\r\nEMAIL:${fields.email || ''}\r\nORG:${fields.company || ''}\r\nEND:VCARD`
      break
    default: data = fields.main || ''
  }
  if (dynamicEnabled && type === 'url') {
    const slug = shortSlug || 'demo'
    const prefix = useBrandedDomain ? 'https://go.qrwave.app/' : 'https://qrwave.app/r/'
    return `${prefix}${slug}`
  }
  return data
}

function findSidebarItem(id) {
  for (const section of SIDEBAR) {
    const item = section.items.find(i => i.id === id)
    if (item) return item
  }
  return null
}

function UpgradeModal({ plan, onClose }) {
  const copy = UPGRADE_COPY[plan] || UPGRADE_COPY.pro
  return (
    <div className="editor-modal-overlay" onClick={onClose}>
      <div className="editor-upgrade-modal" onClick={e => e.stopPropagation()}>
        <button type="button" className="editor-modal-close" onClick={onClose} aria-label="Close">
          <Icon name="x" size={18} />
        </button>
        <div className="upgrade-modal-icon">
          <Icon name="crown" size={28} strokeWidth={1.75} />
        </div>
        <h2>{copy.title}</h2>
        <p>{copy.desc}</p>
        <div className="upgrade-modal-price">
          <span className="upgrade-price">{copy.price}</span>
          <span className="upgrade-price-note">Cancel anytime · 7-day guarantee</span>
        </div>
        <ul className="upgrade-modal-perks">
          {plan === 'pro' ? (
            <>
              <li><Icon name="check" size={16} /> All 6 QR types</li>
              <li><Icon name="check" size={16} /> Dynamic QR & analytics</li>
              <li><Icon name="check" size={16} /> Logo embed & templates</li>
            </>
          ) : (
            <>
              <li><Icon name="check" size={16} /> Bulk CSV → ZIP export</li>
              <li><Icon name="check" size={16} /> Team workspace (10 seats)</li>
              <li><Icon name="check" size={16} /> API & priority support</li>
            </>
          )}
        </ul>
        <div className="upgrade-modal-actions">
          <Link to="/pricing" className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>
            View plans
          </Link>
          <Link to="/signup" className="btn btn-outline" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>
            Get started
          </Link>
        </div>
      </div>
    </div>
  )
}

function PanelHeader({ title, desc, badge }) {
  return (
    <div className="editor-panel-head">
      <div>
        <h2 className="editor-panel-title">{title}</h2>
        {desc && <p className="editor-panel-desc">{desc}</p>}
      </div>
      {badge}
    </div>
  )
}

function ProBadge() {
  return <span className="editor-plan-pill pro">Pro</span>
}

function BusinessBadge() {
  return <span className="editor-plan-pill business">Business</span>
}

export default function Editor() {
  const { user, isAuthenticated, addToHistory } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const canvasRef = useRef(null)
  const logoImgRef = useRef(null)
  const userPlan = getUserPlan(user)

  const [activeId, setActiveId] = useState('url')
  const [activePanel, setActivePanel] = useState('content')
  const [upgradePlan, setUpgradePlan] = useState(null)

  const [tab, setTab] = useState('url')
  const [fields, setFields] = useState({
    main: 'https://example.com',
    subject: '',
    password: '',
    phone: '',
    email: '',
    company: '',
  })
  const [fg, setFg] = useState('#000000')
  const [bg, setBg] = useState('#ffffff')
  const [size, setSize] = useState(200)
  const [ecl, setEcl] = useState('H')
  const [margin, setMargin] = useState(2)
  const [label, setLabel] = useState('')
  const [ready, setReady] = useState(false)
  const [loading, setLoading] = useState(false)

  const [dynamicEnabled, setDynamicEnabled] = useState(false)
  const [useBrandedDomain, setUseBrandedDomain] = useState(false)
  const [shortSlug, setShortSlug] = useState('my-link')
  const [logoName, setLogoName] = useState('')
  const [logoScale, setLogoScale] = useState(0.22)
  const [selectedTemplate, setSelectedTemplate] = useState(PRINT_TEMPLATES[0].name)
  const [bulkProcessing, setBulkProcessing] = useState(false)
  const [bulkProgress, setBulkProgress] = useState({ done: 0, total: 0 })
  const [apiKeyRevealed, setApiKeyRevealed] = useState(false)
  const [teamEmail, setTeamEmail] = useState('')
  const [teamMembers, setTeamMembers] = useState([])
  const [apiKey, setApiKey] = useState(() => getOrCreateApiKey())

  const analytics = useMemo(() => {
    const history = user?.qrHistory || []
    const totalScans = history.reduce((sum, h) => sum + (h.scans || 0), 0) + (user?.totalScans || 0)
    const today = new Date().toDateString()
    const todayScans = history
      .filter(h => h.lastScanAt && new Date(h.lastScanAt).toDateString() === today)
      .reduce((sum, h) => sum + (h.scans || 0), 0)
    const countries = history.flatMap(h => h.countries || [])
    const topCountry = countries.length
      ? Object.entries(countries.reduce((acc, c) => ({ ...acc, [c]: (acc[c] || 0) + 1 }), {}))
          .sort((a, b) => b[1] - a[1])[0]?.[0]
      : null
    return { totalScans, todayScans, topCountry }
  }, [user])

  const timer = useRef(null)

  const trySelectFeature = (item) => {
    if (!editorCanAccess(userPlan, item.plan)) {
      setUpgradePlan(item.plan)
      return
    }
    setActiveId(item.id)
    setActivePanel(item.panel)
    if (QR_TYPE_IDS.includes(item.id)) {
      setTab(item.id)
      if (item.id === 'url') setFields(f => ({ ...f, main: f.main || 'https://example.com' }))
      else if (item.id !== tab) setFields({ main: '', subject: '', password: '', phone: '', email: '', company: '' })
    }
    if (item.id === 'history' && isAuthenticated) {
      navigate('/history')
    }
  }

  const generate = useCallback(async () => {
    const data = buildQRData(tab, fields, dynamicEnabled, shortSlug, useBrandedDomain)
    if (!data.trim()) return
    setLoading(true)
    setReady(false)
    const effectiveEcl = logoImgRef.current ? 'H' : ecl
    try {
      const url = await generateQrDataUrl(data, { width: size, margin, fg, bg, ecl: effectiveEcl })
      const img = new Image()
      img.onload = () => {
        const c = canvasRef.current
        if (!c) return
        c.width = size
        c.height = size
        const ctx = c.getContext('2d')
        ctx.clearRect(0, 0, size, size)
        ctx.drawImage(img, 0, 0, size, size)
        if (logoImgRef.current && editorCanAccess(userPlan, 'pro')) {
          drawLogoOnCanvas(ctx, size, logoImgRef.current, bg, logoScale)
        }
        setLoading(false)
        setReady(true)
      }
      img.onerror = () => setLoading(false)
      img.src = url
    } catch {
      setLoading(false)
    }
  }, [tab, fields, fg, bg, size, ecl, margin, dynamicEnabled, shortSlug, useBrandedDomain, logoScale, userPlan, logoName])

  useEffect(() => {
    clearTimeout(timer.current)
    timer.current = setTimeout(generate, 200)
    return () => clearTimeout(timer.current)
  }, [generate])

  const handleDownload = () => {
    if (!ready) return
    const c = canvasRef.current
    const a = document.createElement('a')
    a.download = `qrwave-${tab}-${Date.now()}.png`
    a.href = c.toDataURL('image/png')
    a.click()
    if (isAuthenticated) {
      const history = user?.qrHistory || []
      if (!UNLOCK_ALL_FEATURES && userPlan === 'free' && history.length >= 5) {
        toast('Free plan allows 5 saved QRs. Upgrade to Pro for unlimited history.', 'info')
        setUpgradePlan('pro')
        return
      }
      addToHistory({
        id: Date.now().toString(),
        type: tab,
        label: label || fields.main || tab,
        data: buildQRData(tab, fields, dynamicEnabled, shortSlug, useBrandedDomain),
        dataUrl: c.toDataURL('image/png'),
        fg,
        bg,
        size,
        ecl: logoImgRef.current ? 'H' : ecl,
        createdAt: new Date().toISOString(),
        scans: 0,
        dynamic: dynamicEnabled,
        shortSlug: dynamicEnabled ? shortSlug : undefined,
      })
      toast('Saved to your QR history', 'success')
    } else {
      toast('Downloaded! Sign in to save history', 'info')
    }
  }

  const handleCopy = () => {
    navigator.clipboard
      .writeText(buildQRData(tab, fields, dynamicEnabled, shortSlug, useBrandedDomain))
      .then(() => toast('Copied to clipboard', 'success'))
      .catch(() => toast('Could not copy to clipboard', 'error'))
  }

  const handleLogoUpload = (file) => {
    if (!file) return
    if (file.size > MAX_LOGO_BYTES) {
      toast('Logo must be 512 KB or smaller', 'error')
      return
    }
    const reader = new FileReader()
    reader.onload = (ev) => {
      const img = new Image()
      img.onload = () => {
        logoImgRef.current = img
        setLogoName(file.name)
        setEcl('H')
        toast('Logo added — using high error correction', 'success')
      }
      img.onerror = () => toast('Could not load image', 'error')
      img.src = ev.target.result
    }
    reader.readAsDataURL(file)
  }

  const handleRemoveLogo = () => {
    logoImgRef.current = null
    setLogoName('')
    toast('Logo removed', 'info')
  }

  const handleExportPdf = async () => {
    if (!ready) return
    const template = PRINT_TEMPLATES.find(t => t.name === selectedTemplate) || PRINT_TEMPLATES[0]
    const data = buildQRData(tab, fields, dynamicEnabled, shortSlug, useBrandedDomain)
    const effectiveEcl = logoImgRef.current ? 'H' : ecl
    try {
      const qrUrl = await generateQrDataUrl(data, {
        width: 512,
        margin,
        fg,
        bg,
        ecl: effectiveEcl,
      })
      if (logoImgRef.current) {
        const tmp = document.createElement('canvas')
        tmp.width = 512
        tmp.height = 512
        const ctx = tmp.getContext('2d')
        const img = new Image()
        await new Promise((resolve, reject) => {
          img.onload = resolve
          img.onerror = reject
          img.src = qrUrl
        })
        ctx.drawImage(img, 0, 0, 512, 512)
        drawLogoOnCanvas(ctx, 512, logoImgRef.current, bg, logoScale)
        await exportTemplatePdf(template, tmp.toDataURL('image/png'), label || fields.main)
      } else {
        await exportTemplatePdf(template, qrUrl, label || fields.main)
      }
      toast(`${template.name} PDF exported`, 'success')
    } catch {
      toast('PDF export failed', 'error')
    }
  }

  const handleBulkCsv = async (file) => {
    if (!file) return
    setBulkProcessing(true)
    try {
      const text = await file.text()
      const urls = parseCsvUrls(text)
      if (!urls.length) {
        toast('CSV must include a url column with at least one row', 'error')
        return
      }
      setBulkProgress({ done: 0, total: urls.length })
      const zip = new JSZip()
      for (let i = 0; i < urls.length; i++) {
        const dataUrl = await generateQrDataUrl(urls[i], {
          width: 320,
          margin: 2,
          fg,
          bg,
          ecl: 'M',
        })
        const base64 = dataUrl.split(',')[1]
        zip.file(`${String(i + 1).padStart(3, '0')}-${slugifyFilename(urls[i])}.png`, base64, { base64: true })
        setBulkProgress({ done: i + 1, total: urls.length })
      }
      const blob = await zip.generateAsync({ type: 'blob' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `qrwave-bulk-${Date.now()}.zip`
      a.click()
      URL.revokeObjectURL(a.href)
      toast(`Exported ${urls.length} QR codes as ZIP`, 'success')
    } catch {
      toast('Bulk export failed', 'error')
    } finally {
      setBulkProcessing(false)
      setBulkProgress({ done: 0, total: 0 })
    }
  }

  const handleCopyApiKey = () => {
    navigator.clipboard.writeText(apiKey).then(() => toast('API key copied', 'success'))
  }

  const handleRegenerateApiKey = () => {
    const key = `qrw_live_${crypto.randomUUID().replace(/-/g, '').slice(0, 24)}`
    localStorage.setItem(API_KEY_STORAGE, key)
    setApiKey(key)
    setApiKeyRevealed(true)
    toast('New API key generated', 'success')
  }

  const handleTeamInvite = (e) => {
    e.preventDefault()
    const email = teamEmail.trim()
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast('Enter a valid email address', 'error')
      return
    }
    if (teamMembers.some(m => m.email === email)) {
      toast('Already invited', 'info')
      return
    }
    setTeamMembers(m => [...m, { email, status: 'pending', invitedAt: new Date().toISOString() }])
    setTeamEmail('')
    toast(`Invitation sent to ${email}`, 'success')
  }

  const applyPreset = (p) => {
    setFg(p.fg)
    setBg(p.bg)
  }

  const activeType = QR_TYPES[tab]
  const activeItem = findSidebarItem(activeId)

  const renderContentPanel = () => (
    <div className="editor-panel">
      <PanelHeader
        title={activeType?.label || 'Content'}
        desc="Enter the data encoded in your QR code. Preview updates live on the right."
      />
      <div className="editor-fields">
        <div className="field-group">
          <label className="label">{activeType?.label}</label>
          <input
            className="input"
            placeholder={activeType?.placeholder}
            value={fields.main}
            onChange={e => setFields(f => ({ ...f, main: e.target.value }))}
          />
        </div>
        {tab === 'email' && (
          <div className="field-group">
            <label className="label">Subject (optional)</label>
            <input
              className="input"
              placeholder="Email subject"
              value={fields.subject}
              onChange={e => setFields(f => ({ ...f, subject: e.target.value }))}
            />
          </div>
        )}
        {tab === 'wifi' && (
          <div className="field-group">
            <label className="label">Wi-Fi Password</label>
            <input
              className="input"
              type="password"
              placeholder="Password"
              value={fields.password}
              onChange={e => setFields(f => ({ ...f, password: e.target.value }))}
            />
          </div>
        )}
        {tab === 'vcard' && (
          <>
            <div className="field-group">
              <label className="label">Phone</label>
              <input
                className="input"
                placeholder="+91 9876543210"
                value={fields.phone}
                onChange={e => setFields(f => ({ ...f, phone: e.target.value }))}
              />
            </div>
            <div className="field-group">
              <label className="label">Email</label>
              <input
                className="input"
                placeholder="your@email.com"
                value={fields.email}
                onChange={e => setFields(f => ({ ...f, email: e.target.value }))}
              />
            </div>
            <div className="field-group">
              <label className="label">Company</label>
              <input
                className="input"
                placeholder="Company name"
                value={fields.company}
                onChange={e => setFields(f => ({ ...f, company: e.target.value }))}
              />
            </div>
          </>
        )}
        <div className="field-group">
          <label className="label">Label (for history)</label>
          <input
            className="input"
            placeholder="e.g. My portfolio QR"
            value={label}
            onChange={e => setLabel(e.target.value)}
          />
        </div>
      </div>
    </div>
  )

  const renderStylePanel = () => (
    <div className="editor-panel">
      <PanelHeader title="Colours & Style" desc="Customise appearance. Included on all plans." />
      <div className="editor-style-grid">
        <div className="field-group">
          <label className="label">QR Color</label>
          <div className="color-row">
            <div
              className="color-swatch-big"
              style={{ background: fg }}
              onClick={() => document.getElementById('e-fg')?.click()}
            >
              <input
                type="color"
                id="e-fg"
                value={fg}
                onChange={e => setFg(e.target.value)}
                style={{ opacity: 0, position: 'absolute', inset: 0 }}
              />
            </div>
            <input
              className="input"
              value={fg}
              style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}
              onChange={e => {
                if (/^#[0-9A-Fa-f]{0,6}$/.test(e.target.value)) setFg(e.target.value)
              }}
            />
          </div>
        </div>
        <div className="field-group">
          <label className="label">Background</label>
          <div className="color-row">
            <div
              className="color-swatch-big"
              style={{ background: bg, border: '1.5px solid var(--border)' }}
              onClick={() => document.getElementById('e-bg')?.click()}
            >
              <input
                type="color"
                id="e-bg"
                value={bg}
                onChange={e => setBg(e.target.value)}
                style={{ opacity: 0, position: 'absolute', inset: 0 }}
              />
            </div>
            <input
              className="input"
              value={bg}
              style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}
              onChange={e => {
                if (/^#[0-9A-Fa-f]{0,6}$/.test(e.target.value)) setBg(e.target.value)
              }}
            />
          </div>
        </div>
      </div>
      <div className="field-group" style={{ marginTop: 16 }}>
        <label className="label">Presets</label>
        <div className="presets-row">
          {PRESETS.map(p => (
            <button
              key={p.name}
              type="button"
              className="preset-btn"
              title={p.name}
              style={{ background: p.bg, border: `2px solid ${p.fg}` }}
              onClick={() => applyPreset(p)}
            >
              <div style={{ width: 10, height: 10, borderRadius: 2, background: p.fg }} />
            </button>
          ))}
        </div>
      </div>
      <div className="editor-row-2" style={{ marginTop: 16 }}>
        <div className="field-group">
          <label className="label">Size</label>
          <div className="size-group">
            {SIZES.map(s => (
              <button
                key={s.l}
                type="button"
                className={`sz-btn ${size === s.v ? 'active' : ''}`}
                onClick={() => setSize(s.v)}
              >
                {s.l}
              </button>
            ))}
          </div>
        </div>
        <div className="field-group">
          <label className="label">Error Correction</label>
          <select className="input" value={ecl} onChange={e => setEcl(e.target.value)} style={{ cursor: 'pointer' }}>
            <option value="L">Low (L)</option>
            <option value="M">Medium (M)</option>
            <option value="Q">Quartile (Q)</option>
            <option value="H">High (H)</option>
          </select>
        </div>
      </div>
      <div className="field-group" style={{ marginTop: 16 }}>
        <label className="label">Quiet Zone (margin): {margin}</label>
        <input
          type="range"
          min={0}
          max={6}
          value={margin}
          onChange={e => setMargin(+e.target.value)}
          className="range-input"
        />
      </div>
    </div>
  )

  const renderLogoPanel = () => (
    <div className="editor-panel">
      <PanelHeader title="Logo Embed" desc="Centre your brand logo on the QR. Uses high error correction (H)." badge={<ProBadge />} />
      <div
        className="editor-upload-zone"
        onDragOver={e => { e.preventDefault(); e.currentTarget.classList.add('drag-over') }}
        onDragLeave={e => e.currentTarget.classList.remove('drag-over')}
        onDrop={e => {
          e.preventDefault()
          e.currentTarget.classList.remove('drag-over')
          handleLogoUpload(e.dataTransfer.files?.[0])
        }}
      >
        <Icon name="image" size={32} strokeWidth={1.5} />
        <p>Upload PNG, JPG, or SVG (max 512 KB)</p>
        <label className="btn btn-outline btn-sm">
          Choose file
          <input
            type="file"
            accept="image/png,image/svg+xml,image/jpeg,image/webp"
            hidden
            onChange={e => handleLogoUpload(e.target.files?.[0])}
          />
        </label>
        {logoName && (
          <div className="editor-logo-meta">
            <span className="editor-upload-name">{logoName}</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleRemoveLogo}>Remove</button>
          </div>
        )}
      </div>
      {logoName && (
        <div className="field-group" style={{ marginTop: 16 }}>
          <label className="label">Logo size: {Math.round(logoScale * 100)}%</label>
          <input
            type="range"
            min={0.12}
            max={0.32}
            step={0.01}
            value={logoScale}
            onChange={e => setLogoScale(+e.target.value)}
            className="range-input"
          />
        </div>
      )}
      <p className="editor-panel-hint">Logo appears live in the preview. Keep contrast high so scans stay reliable.</p>
    </div>
  )

  const renderDynamicPanel = () => (
    <div className="editor-panel">
      <PanelHeader
        title="Dynamic QR"
        desc="Change the destination URL after printing without reprinting the code."
        badge={<ProBadge />}
      />
      <label className="editor-toggle-row">
        <input type="checkbox" checked={dynamicEnabled} onChange={e => setDynamicEnabled(e.target.checked)} />
        <span>Enable dynamic redirect for URL QRs</span>
      </label>
      {dynamicEnabled && (
        <>
          <div className="field-group" style={{ marginTop: 16 }}>
            <label className="label">Destination URL</label>
            <input
              className="input"
              placeholder="https://your-site.com/landing"
              value={fields.main}
              onChange={e => setFields(f => ({ ...f, main: e.target.value }))}
            />
          </div>
          <div className="field-group">
            <label className="label">Short link slug</label>
            <div className="editor-slug-row">
              <span className="editor-slug-prefix">qrwave.app/r/</span>
              <input
                className="input"
                value={shortSlug}
                onChange={e => setShortSlug(e.target.value.replace(/[^a-z0-9-]/gi, '').toLowerCase())}
              />
            </div>
          </div>
          <p className="editor-panel-hint">QR encodes the short link. Update the destination anytime from your dashboard.</p>
        </>
      )}
      {tab !== 'url' && dynamicEnabled && (
        <div className="editor-inline-notice">
          <Icon name="info" size={16} />
          Dynamic mode works best with URL type — switch from the sidebar.
        </div>
      )}
    </div>
  )

  const renderAnalyticsPanel = () => (
    <div className="editor-panel">
      <PanelHeader title="Scan Analytics" desc="Track scans, devices, and trends in real time." badge={<ProBadge />} />
      <div className="editor-stat-grid">
        <div className="editor-stat-card">
          <span className="editor-stat-val">{analytics.totalScans}</span>
          <span className="editor-stat-lbl">Total scans</span>
        </div>
        <div className="editor-stat-card">
          <span className="editor-stat-val">{analytics.todayScans}</span>
          <span className="editor-stat-lbl">Today</span>
        </div>
        <div className="editor-stat-card">
          <span className="editor-stat-val">{analytics.topCountry || '—'}</span>
          <span className="editor-stat-lbl">Top country</span>
        </div>
      </div>
      {isAuthenticated && (user?.qrHistory?.length || 0) > 0 ? (
        <ul className="editor-recent-scans">
          {(user.qrHistory || []).slice(0, 5).map(h => (
            <li key={h.id}>
              <span className="editor-recent-label">{h.label || h.type}</span>
              <span className="editor-recent-scans-count">{h.scans || 0} scans</span>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="editor-panel-hint">Analytics activate when you save a dynamic or tracked QR. View full reports on your dashboard.</p>
      {isAuthenticated && (
        <Link to="/dashboard" className="btn btn-outline btn-sm" style={{ marginTop: 12 }}>
          Open dashboard
        </Link>
      )}
    </div>
  )

  const renderShortlinkPanel = () => (
    <div className="editor-panel">
      <PanelHeader title="Branded Short Link" desc="Use your brand domain for short redirect links." badge={<ProBadge />} />
      <label className="editor-toggle-row">
        <input
          type="checkbox"
          checked={useBrandedDomain}
          onChange={e => {
            setUseBrandedDomain(e.target.checked)
            if (e.target.checked) {
              setDynamicEnabled(true)
              setTab('url')
              setActiveId('url')
            }
          }}
        />
        <span>Use branded domain (go.qrwave.app)</span>
      </label>
      <div className="field-group" style={{ marginTop: 16 }}>
        <label className="label">Custom slug</label>
        <div className="editor-slug-row">
          <span className="editor-slug-prefix">{SHORT_LINK_DOMAINS.branded}</span>
          <input
            className="input"
            value={shortSlug}
            onChange={e => setShortSlug(e.target.value.replace(/[^a-z0-9-]/gi, '').toLowerCase())}
          />
        </div>
      </div>
      <div className="field-group">
        <label className="label">Destination</label>
        <input
          className="input"
          placeholder="https://example.com"
          value={fields.main}
          onChange={e => setFields(f => ({ ...f, main: e.target.value }))}
        />
      </div>
      {ready && (
        <div className="editor-shortlink-preview">
          <span className="label">Encoded link</span>
          <code>{buildQRData('url', fields, true, shortSlug, true)}</code>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => {
            navigator.clipboard.writeText(buildQRData('url', fields, true, shortSlug, true))
            toast('Short link copied', 'success')
          }}>
            Copy link
          </button>
        </div>
      )}
    </div>
  )

  const renderTemplatesPanel = () => (
    <div className="editor-panel">
      <PanelHeader title="Print Templates" desc="Export QR layouts for print-ready PDFs." badge={<ProBadge />} />
      <div className="editor-template-grid">
        {PRINT_TEMPLATES.map(t => (
          <button
            key={t.name}
            type="button"
            className={`editor-template-card ${selectedTemplate === t.name ? 'selected' : ''}`}
            onClick={() => setSelectedTemplate(t.name)}
          >
            <Icon name="layout" size={22} />
            <span className="editor-template-name">{t.name}</span>
            <span className="editor-template-size">{t.size}</span>
          </button>
        ))}
      </div>
      <button type="button" className="btn btn-primary btn-sm" style={{ marginTop: 16 }} disabled={!ready} onClick={handleExportPdf}>
        Export PDF — {selectedTemplate}
      </button>
    </div>
  )

  const renderBulkPanel = () => (
    <div className="editor-panel">
      <PanelHeader title="Bulk CSV Generator" desc="Upload URLs and download a ZIP of QR codes." badge={<BusinessBadge />} />
      <div
        className="editor-upload-zone"
        onDragOver={e => { e.preventDefault(); e.currentTarget.classList.add('drag-over') }}
        onDragLeave={e => e.currentTarget.classList.remove('drag-over')}
        onDrop={e => {
          e.preventDefault()
          e.currentTarget.classList.remove('drag-over')
          if (!bulkProcessing) handleBulkCsv(e.dataTransfer.files?.[0])
        }}
      >
        <Icon name="spreadsheet" size={32} strokeWidth={1.5} />
        <p>Drop a CSV with a <code>url</code> column, or click to browse</p>
        <label className={`btn btn-outline btn-sm ${bulkProcessing ? 'disabled' : ''}`}>
          Upload CSV
          <input
            type="file"
            accept=".csv,text/csv"
            hidden
            disabled={bulkProcessing}
            onChange={e => handleBulkCsv(e.target.files?.[0])}
          />
        </label>
        {bulkProcessing && (
          <div className="editor-bulk-progress">
            <div className="editor-bulk-bar">
              <div
                className="editor-bulk-fill"
                style={{ width: bulkProgress.total ? `${(bulkProgress.done / bulkProgress.total) * 100}%` : '0%' }}
              />
            </div>
            <span>Generating {bulkProgress.done} / {bulkProgress.total}…</span>
          </div>
        )}
      </div>
      <p className="editor-panel-hint">Uses your current colours. Each row becomes a PNG inside a ZIP file.</p>
    </div>
  )

  const renderTeamPanel = () => (
    <div className="editor-panel">
      <PanelHeader title="Team Workspace" desc="Share libraries, presets, and analytics with your team." badge={<BusinessBadge />} />
      <ul className="editor-feature-list">
        <li><Icon name="users" size={18} /> Up to 10 members on Business</li>
        <li><Icon name="folder" size={18} /> Shared QR library</li>
        <li><Icon name="palette" size={18} /> Brand preset sync</li>
        <li><Icon name="bell" size={18} /> Scan alerts for the team</li>
      </ul>
      <form className="editor-team-invite" onSubmit={handleTeamInvite}>
        <div className="field-group">
          <label className="label">Invite by email</label>
          <div className="editor-api-key-row">
            <input
              className="input"
              type="email"
              placeholder="colleague@company.com"
              value={teamEmail}
              onChange={e => setTeamEmail(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm">Invite</button>
          </div>
        </div>
      </form>
      {teamMembers.length > 0 && (
        <ul className="editor-team-list">
          {teamMembers.map(m => (
            <li key={m.email}>
              <span>{m.email}</span>
              <span className="editor-team-status">{m.status}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )

  const renderApiPanel = () => (
    <div className="editor-panel">
      <PanelHeader title="API Access" desc="Generate and manage QRs programmatically." badge={<BusinessBadge />} />
      <div className="field-group">
        <label className="label">API key</label>
        <div className="editor-api-key-row">
          <input
            className="input"
            readOnly
            value={apiKeyRevealed ? apiKey : maskApiKey(apiKey)}
            style={{ fontFamily: 'var(--font-mono)' }}
          />
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setApiKeyRevealed(r => !r)}>
            {apiKeyRevealed ? 'Hide' : 'Reveal'}
          </button>
        </div>
      </div>
      <div className="editor-export-actions" style={{ marginTop: 12 }}>
        <button type="button" className="btn btn-outline btn-sm" onClick={handleCopyApiKey}>
          Copy key
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={handleRegenerateApiKey}>
          Regenerate
        </button>
      </div>
      <div className="editor-api-example">
        <span className="label">Example request</span>
        <pre>{`curl -X POST https://api.qrwave.app/v1/qr \\
  -H "Authorization: Bearer ${apiKeyRevealed ? apiKey : maskApiKey(apiKey)}" \\
  -d '{"url":"https://example.com","size":320}'`}</pre>
      </div>
      <p className="editor-panel-hint">10,000 requests/month on Business. Docs available in Support.</p>
    </div>
  )

  const renderExportPanel = () => (
    <div className="editor-panel">
      <PanelHeader title="Download PNG" desc="Export your QR at the selected size and quality." />
      <div className="editor-export-actions">
        <button type="button" className="btn btn-primary" onClick={handleDownload} disabled={!ready}>
          <Icon name="download" size={16} />
          Download PNG
        </button>
        <button type="button" className="btn btn-outline" onClick={handleCopy} disabled={!ready}>
          Copy encoded data
        </button>
      </div>
      <div className="editor-export-meta">
        <div><span className="label">Format</span> PNG</div>
        <div><span className="label">Dimensions</span> {size}×{size}px</div>
        <div><span className="label">ECL</span> {ecl}</div>
      </div>
    </div>
  )

  const renderHistoryPanel = () => (
    <div className="editor-panel">
      <PanelHeader
        title="QR History"
        desc={userPlan === 'free' ? 'Free plan saves up to 5 QRs. Pro includes unlimited history.' : 'Unlimited saved QRs on your plan.'}
      />
      {isAuthenticated ? (
        <>
          <p className="editor-panel-desc">
            You have <strong>{user?.qrHistory?.length || 0}</strong>
            {userPlan === 'free' ? ' / 5' : ''} QRs saved.
          </p>
          <Link to="/history" className="btn btn-primary btn-sm">
            <Icon name="history" size={16} />
            Open library
          </Link>
        </>
      ) : (
        <div className="editor-signin-nudge" style={{ marginTop: 0 }}>
          <Icon name="user" size={15} />
          <Link to="/signup">Sign in free</Link> to save and sync your QR library
        </div>
      )}
    </div>
  )

  const renderExtensionPanel = () => (
    <div className="editor-panel">
      <PanelHeader title="Chrome Extension" desc="Generate QRs for any page from your browser toolbar." />
      <p className="editor-panel-desc">Included on all plans. Install from the Chrome Web Store.</p>
      <a
        href="https://chrome.google.com/webstore"
        target="_blank"
        rel="noreferrer"
        className="btn btn-outline"
        style={{ marginTop: 12 }}
      >
        <Icon name="plug" size={16} />
        Add to Chrome — Free
      </a>
    </div>
  )

  const renderPanel = () => {
    switch (activePanel) {
      case 'content': return renderContentPanel()
      case 'style': return renderStylePanel()
      case 'logo': return renderLogoPanel()
      case 'dynamic': return renderDynamicPanel()
      case 'analytics': return renderAnalyticsPanel()
      case 'shortlink': return renderShortlinkPanel()
      case 'templates': return renderTemplatesPanel()
      case 'bulk': return renderBulkPanel()
      case 'team': return renderTeamPanel()
      case 'api': return renderApiPanel()
      case 'export': return renderExportPanel()
      case 'history': return renderHistoryPanel()
      case 'extension': return renderExtensionPanel()
      default: return renderContentPanel()
    }
  }

  const activeSection = SIDEBAR.find(s => s.items.some(i => i.id === activeId))

  return (
    <div className="editor-page page-enter">
      <div className="editor-shell">
        <aside className="editor-sidebar" aria-label="Editor features">
          <div className="editor-sidebar-head">
            <span className={`editor-sidebar-plan-badge ${userPlan}`}>
              {requiredPlanLabel(userPlan)}
            </span>
            {userPlan !== 'business' && (
              <Link to="/pricing" className="btn btn-primary btn-sm editor-sidebar-upgrade">
                <Icon name="zap" size={14} />
                Upgrade
              </Link>
            )}
          </div>

          <nav className="editor-sidebar-nav">
            {SIDEBAR.map(section => (
              <div key={section.title} className="editor-sidebar-menu">
                <div className="editor-sidebar-menu-title">{section.title}</div>
                <ul className="editor-sidebar-submenu">
                  {section.items.map(item => {
                    const locked = !editorCanAccess(userPlan, item.plan)
                    const isActive = activeId === item.id
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          className={`editor-sidebar-item ${isActive ? 'active' : ''} ${locked ? 'locked' : ''}`}
                          onClick={() => trySelectFeature(item)}
                        >
                          <span className="editor-sidebar-icon">
                            <Icon name={item.icon} size={17} strokeWidth={1.75} />
                          </span>
                          <span className="editor-sidebar-text">{item.label}</span>
                          {locked ? (
                            <span className="editor-sidebar-lock" title={`Requires ${requiredPlanLabel(item.plan)}`}>
                              <Icon name="lock" size={11} />
                            </span>
                          ) : item.plan !== 'free' ? (
                            <span className={`editor-sidebar-plan-tag ${item.plan}`}>
                              {requiredPlanLabel(item.plan)}
                            </span>
                          ) : null}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </aside>

        <div className="editor-workspace">
          <header className="editor-workspace-bar">
            <div className="editor-workspace-breadcrumb">
              {activeSection && (
                <span className="editor-workspace-menu">{activeSection.title}</span>
              )}
              {activeSection && <span className="editor-workspace-chevron">/</span>}
              <h1 className="editor-workspace-title">{activeItem?.label || 'Create QR'}</h1>
            </div>
          </header>

          <div className="editor-workspace-inner">
            <main className="editor-main">{renderPanel()}</main>

            <aside className="editor-preview" aria-label="QR preview">
              <div className="editor-preview-card">
                <div className="preview-header">
                  <div className="editor-section-title" style={{ margin: 0 }}>Preview</div>
                  <div className="preview-meta">
                    {size}×{size}px · ECL:{ecl}
                    {dynamicEnabled && tab === 'url' && (useBrandedDomain ? ' · Branded' : ' · Dynamic')}
                    {logoName && ' · Logo'}
                  </div>
                </div>
                <div className="qr-preview-box" style={{ background: bg }}>
                  {loading && (
                    <div className="preview-spinner">
                      <div className="spin-ring" />
                    </div>
                  )}
                  <canvas
                    ref={canvasRef}
                    className="preview-canvas"
                    style={{ display: loading ? 'none' : 'block', borderRadius: 8 }}
                  />
                </div>
                <div className="preview-actions">
                  <button type="button" className="btn btn-primary" onClick={handleDownload} disabled={!ready}>
                    <Icon name="download" size={16} />
                    Download PNG
                  </button>
                  <button type="button" className="btn btn-outline" onClick={handleCopy} disabled={!ready}>
                    Copy Data
                  </button>
                </div>
                {!isAuthenticated && (
                  <div className="editor-signin-nudge">
                    <Icon name="user" size={15} />
                    <Link to="/signup">Sign in free</Link> to save your QR history
                  </div>
                )}
              </div>
            </aside>
          </div>
        </div>
      </div>

      {upgradePlan && <UpgradeModal plan={upgradePlan} onClose={() => setUpgradePlan(null)} />}
    </div>
  )
}
