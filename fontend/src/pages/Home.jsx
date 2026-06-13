import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { FeatureIcon, Icon } from '../components/Icon'
import './Home.css'

const FEATURES = [
  { icon: 'zap', title: 'Instant QR Generation', desc: 'Generate a QR code for any URL in milliseconds. Works offline — no server needed.' },
  { icon: 'palette', title: 'Full Customisation', desc: 'Change QR colour, background, size, add your logo, choose dot styles, and save brand presets.' },
  { icon: 'bar-chart', title: 'Scan Analytics', desc: 'Track every scan in real time. See total scans, daily trends, country breakdown, and device types.' },
  { icon: 'link', title: 'Dynamic QR Codes', desc: 'Change the destination URL after printing — without reprinting. Essential for physical marketing.' },
  { icon: 'folder', title: 'QR History Library', desc: 'Every QR you generate is saved to your personal library. Search, rename, re-download anytime.' },
  { icon: 'file-text', title: 'Bulk Generator', desc: 'Upload a CSV of URLs and download a ZIP of QR codes in one click. Save hours of manual work.' },
  { icon: 'printer', title: 'Print Templates', desc: 'Ready-made templates for business cards, flyers, menus, and event badges. Export as PDF.' },
  { icon: 'users', title: 'Team Workspace', desc: 'Share QR libraries, brand presets, and analytics with your whole team under one account.' },
]

const PRICING = [
  {
    name: 'Free', price: '$0', period: 'forever',
    color: 'gray', popular: false,
    features: ['5 QR codes saved','Basic QR generation','Colour customisation','PNG download','Chrome extension'],
    cta: 'Get Started Free',
  },
  {
    name: 'Pro', price: '$9', period: 'per month',
    color: 'blue', popular: true,
    features: ['Unlimited QR history','Scan analytics dashboard','Dynamic QR codes','Logo embed','Print templates','Branded short links'],
    cta: 'Start Pro — $9/mo',
  },
  {
    name: 'Business', price: '$29', period: 'per month',
    color: 'dark', popular: false,
    features: ['Everything in Pro','Bulk CSV generator','Team workspace (5 seats)','Scan alerts & notifications','Priority support','API access'],
    cta: 'Start Business',
  },
]

const STATS = [
  { value: '50K+', label: 'QR codes created' },
  { value: '2.1M', label: 'Scans tracked' },
  { value: '4.9', label: 'Chrome store rating', star: true },
  { value: '12K+', label: 'Active users' },
]

export default function Home() {
  const { isAuthenticated } = useAuth()

  return (
    <div className="home page-enter">
      {/* ── Hero ── */}
      <section className="hero">
        <div className="hero-bg">
          <div className="hero-blob b1" />
          <div className="hero-blob b2" />
          <div className="hero-grid" />
        </div>
        <div className="container hero-inner">
          <div className="hero-text">
            <div className="hero-badge badge badge-blue">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
              Chrome Extension + Web App
            </div>
            <h1 className="hero-title">
              Generate, Track &<br />
              <span className="hero-accent">Share QR Codes</span><br />
              that actually work
            </h1>
            <p className="hero-desc">
              The most powerful QR code platform for marketers, developers, and teams.
              Instant generation, real-time analytics, dynamic codes — all in one place.
            </p>
            <div className="hero-ctas">
              <Link to={isAuthenticated ? '/editor' : '/signup'} className="btn btn-primary btn-lg">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
                {isAuthenticated ? 'Open Editor' : 'Start for Free'}
              </Link>
              <a href="https://chrome.google.com/webstore" target="_blank" rel="noreferrer" className="btn btn-outline btn-lg">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><line x1="21.17" y1="8" x2="12" y2="8"/><line x1="3.95" y1="6.06" x2="8.54" y2="14"/><line x1="10.88" y1="21.94" x2="15.46" y2="14"/></svg>
                Add to Chrome — Free
              </a>
            </div>
            <p className="hero-note">No credit card required · Free plan forever</p>
          </div>
          <div className="hero-visual">
            <div className="hero-card">
              <div className="hc-header">
                <div className="hc-dot r" /><div className="hc-dot y" /><div className="hc-dot g" />
                <span className="hc-title">QR Wave Editor</span>
              </div>
              <div className="hc-qr">
                <div className="qr-preview">
                  <div className="qr-grid">
                    {Array.from({length:49}).map((_,i) => (
                      <div key={i} className={`qr-cell ${[0,1,2,3,4,5,6,7,14,21,28,35,42,43,44,45,46,47,48,8,15,22,10,17,24,3,31,38,10,12,36,38,25,26,33,27,34,20,13,41].includes(i)?'dark':''}`} />
                    ))}
                  </div>
                </div>
              </div>
              <div className="hc-controls">
                <div className="hc-url">
                  <div className="hc-dot-green" />
                  <span>qrwave.app/demo</span>
                </div>
                <div className="hc-stats">
                  <div className="hc-stat"><span className="hc-num">284</span><span className="hc-lbl">scans</span></div>
                  <div className="hc-divider" />
                  <div className="hc-stat"><span className="hc-num">12</span><span className="hc-lbl">today</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats ── */}
      <section className="stats-bar">
        <div className="container stats-inner">
          {STATS.map(s => (
            <div key={s.label} className="stat-item">
              <div className="stat-value">
                {s.value}
                {s.star && <Icon name="star" size={18} className="stat-icon-inline" strokeWidth={2} fill="#F59E0B" />}
              </div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Features ── */}
      <section className="features" id="features">
        <div className="container">
          <div className="section-header">
            <div className="badge badge-blue">Features</div>
            <h2 className="section-title">Everything you need to go further</h2>
            <p className="section-desc">From basic QR generation to enterprise analytics and team collaboration — QR Wave grows with you.</p>
          </div>
          <div className="features-grid">
            {FEATURES.map(f => (
              <div key={f.title} className="feature-card card card-hover">
                <FeatureIcon name={f.icon} />
                <h3 className="feature-title">{f.title}</h3>
                <p className="feature-desc">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section className="cta-banner">
        <div className="container cta-inner">
          <div className="cta-text">
            <h2>Try the QR Editor right now</h2>
            <p>No account needed to try. Sign up to save and track your QRs.</p>
          </div>
          <div className="cta-btns">
            <Link to="/editor" className="btn btn-primary btn-lg">Open Editor</Link>
            {!isAuthenticated && <Link to="/signup" className="btn btn-outline btn-lg" style={{color:'#fff',borderColor:'rgba(255,255,255,.3)'}}>Create Free Account</Link>}
          </div>
        </div>
      </section>

      {/* ── Pricing ── */}
      <section className="pricing" id="pricing">
        <div className="container">
          <div className="section-header">
            <div className="badge badge-blue">Pricing</div>
            <h2 className="section-title">Simple, transparent pricing</h2>
            <p className="section-desc">Start free. Upgrade when you need more power.</p>
          </div>
          <div className="pricing-grid">
            {PRICING.map(p => (
              <div key={p.name} className={`pricing-card ${p.popular ? 'popular' : ''}`}>
                {p.popular && <div className="popular-badge">Most Popular</div>}
                <div className="pricing-name">{p.name}</div>
                <div className="pricing-price">
                  <span className="price-amount">{p.price}</span>
                  <span className="price-period">/{p.period}</span>
                </div>
                <ul className="pricing-features">
                  {p.features.map(f => (
                    <li key={f}>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  to={isAuthenticated ? '/editor' : '/signup'}
                  className={`btn ${p.popular ? 'btn-primary' : 'btn-outline'} pricing-cta`}
                >
                  {p.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
