import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Icon } from '../components/Icon'
import './Pricing.css'

function CompareCell({ value }) {
  if (value === '✓') {
    return (
      <span className="compare-check">
        <Icon name="check" size={18} strokeWidth={2.5} />
      </span>
    )
  }
  if (value === '—') {
    return (
      <span className="compare-dash">
        <Icon name="minus" size={18} strokeWidth={2} />
      </span>
    )
  }
  return <span className="val">{value}</span>
}

const PLANS = [
  {
    id:'free', name:'Free', monthly:0, annual:0,
    badge:null, color:'gray',
    desc:'Perfect for individuals trying out QR Wave.',
    features:[
      {t:'5 QR codes saved to history'},
      {t:'Basic QR generation (URL, Text)'},
      {t:'Colour & size customisation'},
      {t:'PNG download'},
      {t:'Chrome extension access'},
      {t:'Community support'},
    ],
    missing:['Analytics dashboard','Dynamic QR codes','Logo embed','Bulk generator','Team workspace'],
    cta:'Get Started Free', ctaLink:'/signup', outline:true,
  },
  {
    id:'pro', name:'Pro', monthly:9, annual:7,
    badge:'Most Popular', color:'blue',
    desc:'For marketers and creators who need more power.',
    features:[
      {t:'Unlimited QR history'},
      {t:'All QR types (WiFi, vCard, Email, Phone)'},
      {t:'Scan analytics & insights'},
      {t:'Dynamic QR codes (edit after print)'},
      {t:'Logo & brand embed'},
      {t:'Print-ready templates'},
      {t:'Branded short links'},
      {t:'Email support (24h)'},
    ],
    missing:['Team workspace','Bulk CSV generator','API access'],
    cta:'Start Pro Plan', ctaLink:'/signup', outline:false,
  },
  {
    id:'business', name:'Business', monthly:29, annual:23,
    badge:'Best for Teams', color:'dark',
    desc:'For growing teams with advanced QR needs.',
    features:[
      {t:'Everything in Pro'},
      {t:'Team workspace (up to 10 members)'},
      {t:'Bulk CSV → ZIP generator'},
      {t:'Scan alerts & notifications'},
      {t:'Advanced analytics (country, device)'},
      {t:'API access (10K calls/mo)'},
      {t:'Priority support (2h)'},
      {t:'Custom domain for short links'},
    ],
    missing:[],
    cta:'Start Business Plan', ctaLink:'/signup', outline:false,
  },
]

const FAQS = [
  {q:'Can I switch plans anytime?', a:'Yes. You can upgrade or downgrade your plan at any time. Changes take effect immediately and we prorate the billing difference.'},
  {q:'Is there a free trial for paid plans?', a:'We offer a 7-day money-back guarantee on all paid plans. If you\'re not satisfied, email us for a full refund — no questions asked.'},
  {q:'What payment methods do you accept?', a:'We accept all major credit/debit cards (Visa, Mastercard, Amex, Rupay) and UPI through Stripe\'s secure payment system.'},
  {q:'Do QR codes expire on the Free plan?', a:'No — your QR codes never expire. However, on the Free plan only 5 QRs are saved to your history at a time.'},
  {q:'What happens to my dynamic QR codes if I downgrade?', a:'Your existing dynamic QR codes will continue to redirect correctly. However, you won\'t be able to edit them or create new dynamic QRs until you re-upgrade.'},
  {q:'Can I use QR Wave for commercial projects?', a:'Absolutely. All plans, including the Free plan, allow commercial use of generated QR codes.'},
]

export default function Pricing() {
  const { isAuthenticated, user } = useAuth()
  const [annual, setAnnual] = useState(false)
  const [openFaq, setOpenFaq] = useState(null)

  return (
    <div className="pricing-page page-enter">
      {/* Hero */}
      <section className="pricing-hero">
        <div className="container">
          <div className="badge badge-blue" style={{marginBottom:16}}>Pricing</div>
          <h1 className="pricing-h1">Simple, honest pricing</h1>
          <p className="pricing-sub">Start free. Upgrade when your QR needs grow. No hidden fees.</p>

          {/* Billing toggle */}
          <div className="billing-toggle">
            <span className={!annual ? 'active' : ''}>Monthly</span>
            <button
              className={`toggle-btn ${annual ? 'on' : ''}`}
              onClick={() => setAnnual(a => !a)}
              aria-label="Toggle annual billing"
            >
              <div className="toggle-knob" />
            </button>
            <span className={annual ? 'active' : ''}>
              Annual <span className="save-chip">Save 20%</span>
            </span>
          </div>
        </div>
      </section>

      {/* Plans */}
      <section className="plans-section">
        <div className="container">
          <div className="plans-grid">
            {PLANS.map(p => {
              const price = annual ? p.annual : p.monthly
              const isCurrent = isAuthenticated && user?.plan === p.id
              return (
                <div key={p.id} className={`plan-card ${p.color === 'blue' ? 'plan-featured' : ''}`}>
                  {p.badge && <div className="plan-badge">{p.badge}</div>}
                  <div className="plan-top">
                    <div className="plan-name">{p.name}</div>
                    <p className="plan-desc">{p.desc}</p>
                    <div className="plan-price">
                      <span className="plan-dollar">$</span>
                      <span className="plan-amount">{price}</span>
                      <span className="plan-period">/{annual ? 'mo, billed annually' : 'month'}</span>
                    </div>
                    {annual && p.monthly > 0 && (
                      <div className="plan-savings">
                        You save ${(p.monthly - p.annual) * 12}/year
                      </div>
                    )}
                  </div>

                  <div className="plan-divider" />

                  <ul className="plan-features">
                    {p.features.map(f => (
                      <li key={f.t} className="plan-feat">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
                        {f.t}
                      </li>
                    ))}
                    {p.missing.map(f => (
                      <li key={f} className="plan-feat missing">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--subtle)" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                        {f}
                      </li>
                    ))}
                  </ul>

                  {isCurrent ? (
                    <div className="plan-current-badge">
                      <Icon name="check" size={16} strokeWidth={2.5} />
                      Your current plan
                    </div>
                  ) : (
                    <Link
                      to={p.ctaLink}
                      className={`btn ${p.outline ? 'btn-outline' : 'btn-primary'} plan-cta`}
                    >
                      {p.cta}
                    </Link>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Comparison table */}
      <section className="compare-section">
        <div className="container">
          <h2 className="compare-title">Compare all features</h2>
          <div className="compare-table-wrap">
            <table className="compare-table">
              <thead>
                <tr>
                  <th>Feature</th>
                  <th>Free</th>
                  <th className="th-featured">Pro</th>
                  <th>Business</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['QR codes in history','5','Unlimited','Unlimited'],
                  ['QR types','URL, Text','All 6 types','All 6 types'],
                  ['Colour customisation','✓','✓','✓'],
                  ['PNG download','✓','✓','✓'],
                  ['Chrome extension','✓','✓','✓'],
                  ['Scan analytics','—','✓','✓'],
                  ['Dynamic QR codes','—','✓','✓'],
                  ['Logo embed','—','✓','✓'],
                  ['Print templates','—','✓','✓'],
                  ['Branded short links','—','✓','✓'],
                  ['Bulk CSV generator','—','—','✓'],
                  ['Team workspace','—','—','Up to 10'],
                  ['API access','—','—','10K/mo'],
                  ['Support','Community','Email 24h','Priority 2h'],
                ].map(([feat, free, pro, biz], i) => (
                  <tr key={i}>
                    <td>{feat}</td>
                    <td><CompareCell value={free} /></td>
                    <td className="td-featured"><CompareCell value={pro} /></td>
                    <td><CompareCell value={biz} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="faq-section">
        <div className="container">
          <h2 className="compare-title">Frequently asked questions</h2>
          <div className="faq-list">
            {FAQS.map((f,i) => (
              <div key={i} className={`faq-item ${openFaq===i?'open':''}`}>
                <button className="faq-q" onClick={() => setOpenFaq(openFaq===i?null:i)}>
                  {f.q}
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{transform: openFaq===i?'rotate(180deg)':'none', transition:'transform .2s', flexShrink:0}}>
                    <polyline points="6 9 12 15 18 9"/>
                  </svg>
                </button>
                {openFaq === i && <div className="faq-a">{f.a}</div>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="pricing-cta-bar">
        <div className="container" style={{textAlign:'center'}}>
          <h2>Ready to get started?</h2>
          <p>Join thousands of creators using QR Wave every day.</p>
          <div style={{display:'flex',gap:12,justifyContent:'center',marginTop:24,flexWrap:'wrap'}}>
            <Link to="/signup" className="btn btn-primary btn-lg">Start for Free</Link>
            <Link to="/editor" className="btn btn-outline btn-lg">Try the Editor</Link>
          </div>
        </div>
      </section>
    </div>
  )
}
