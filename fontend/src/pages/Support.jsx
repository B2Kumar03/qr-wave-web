import { useState } from 'react'
import { useToast } from '../context/ToastContext'
import { Icon } from '../components/Icon'
import './Support.css'

const CATEGORIES = [
  { id:'getting-started', icon:'rocket', label:'Getting Started' },
  { id:'editor', icon:'pencil', label:'QR Editor' },
  { id:'analytics', icon:'bar-chart', label:'Analytics' },
  { id:'billing', icon:'credit-card', label:'Billing & Plans' },
  { id:'extension', icon:'plug', label:'Chrome Extension' },
  { id:'account', icon:'user', label:'Account' },
]

const ARTICLES = [
  { id:1, cat:'getting-started', title:'How to create your first QR code', time:'2 min', popular:true, content:'Open the QR Editor from the top navigation. Choose your QR type (URL, Text, Email, etc.), enter your content, customise the style, and click Download PNG. That\'s it!' },
  { id:2, cat:'getting-started', title:'Installing the Chrome extension', time:'3 min', popular:true, content:'Visit the Chrome Web Store, search for "QR Wave", and click Add to Chrome. Once installed, click the QR Wave icon in your toolbar to generate a QR code for any webpage you\'re visiting.' },
  { id:3, cat:'getting-started', title:'Signing up and creating your account', time:'2 min', popular:false, content:'Click "Get Started" in the top navigation. You can sign up with your email or continue with Google. Once signed in, your QR codes are automatically saved to your history.' },
  { id:4, cat:'editor', title:'Supported QR code types', time:'3 min', popular:true, content:'QR Wave supports: URL (any web link), Plain Text, Email (opens mail app), Phone (opens dialer), Wi-Fi (auto-connects), and vCard (adds contact). Select the type from the left panel in the editor.' },
  { id:5, cat:'editor', title:'How to embed your logo in a QR code', time:'4 min', popular:false, content:'Logo embed is a Pro feature. After upgrading, you\'ll see a "Logo" upload button in the editor. Upload your PNG or SVG logo — it\'s automatically centered. We use High error correction so the QR remains scannable.' },
  { id:6, cat:'editor', title:'Understanding error correction levels', time:'3 min', popular:false, content:'Error Correction Level (ECL) determines how much of the QR can be damaged while still being readable. L=7%, M=15%, Q=25%, H=30%. Use High (H) if you\'re embedding a logo. Use Low (L) for simpler QRs that need fewer modules.' },
  { id:7, cat:'analytics', title:'How scan tracking works', time:'4 min', popular:true, content:'When you create a QR with analytics enabled (Pro), the QR points to a smart redirect URL. Every scan is logged with timestamp, country, and device type before redirecting to your target URL. The original experience is unchanged for end users.' },
  { id:8, cat:'analytics', title:'What are Dynamic QR codes?', time:'5 min', popular:true, content:'Dynamic QR codes let you change the destination URL after the QR code has been printed. The QR always points to our redirect service — you just update where that redirects to. This is the #1 reason businesses pay for QR tools.' },
  { id:9, cat:'billing', title:'How do I upgrade to Pro?', time:'2 min', popular:false, content:'Go to Pricing in the navigation, choose your plan, and click the plan button. You\'ll be redirected to our secure Stripe checkout page. After payment, your account is upgraded immediately.' },
  { id:10, cat:'billing', title:'Can I cancel anytime?', time:'1 min', popular:false, content:'Yes. You can cancel your subscription anytime from your account settings. You\'ll retain Pro access until the end of your current billing period. We also offer a 7-day money-back guarantee.' },
  { id:11, cat:'extension', title:'Why isn\'t the extension detecting my URL?', time:'3 min', popular:false, content:'Some pages (like Chrome settings, extension pages, or PDF files) restrict extension access. Try refreshing the page and clicking the extension icon again. If the issue persists, manually paste the URL into the URL field.' },
  { id:12, cat:'account', title:'How to delete your account', time:'2 min', popular:false, content:'Go to your account settings (click your avatar in the top right). Scroll to the bottom and click "Delete Account". This permanently removes all your data including QR history and analytics. This action cannot be undone.' },
]

function CatLabel({ catId }) {
  const cat = CATEGORIES.find(c => c.id === catId)
  if (!cat) return null
  return (
    <span className="cat-label-inline">
      <Icon name={cat.icon} size={14} strokeWidth={2} />
      {cat.label}
    </span>
  )
}

function ReadTime({ time }) {
  return (
    <span className="read-time">
      <Icon name="clock" size={13} strokeWidth={2} />
      {time} read
    </span>
  )
}

export default function Support() {
  const { toast } = useToast()
  const [search, setSearch] = useState('')
  const [activeCat, setActiveCat] = useState('all')
  const [openArticle, setOpenArticle] = useState(null)
  const [contactForm, setContactForm] = useState({ name:'', email:'', subject:'', message:'' })
  const [sending, setSending] = useState(false)

  const filtered = ARTICLES.filter(a => {
    const matchCat = activeCat === 'all' || a.cat === activeCat
    const matchSearch = !search ||
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.content.toLowerCase().includes(search.toLowerCase())
    return matchCat && matchSearch
  })

  const popular = ARTICLES.filter(a => a.popular)

  const handleContact = async (e) => {
    e.preventDefault()
    if (!contactForm.name || !contactForm.email || !contactForm.message) {
      toast('Please fill all required fields', 'error'); return
    }
    setSending(true)
    await new Promise(r => setTimeout(r, 1200))
    setSending(false)
    toast('Message sent! We\'ll reply within 24 hours', 'success')
    setContactForm({ name:'', email:'', subject:'', message:'' })
  }

  return (
    <div className="support-page page-enter">
      <section className="support-hero">
        <div className="container">
          <h1 className="support-h1">How can we help?</h1>
          <p className="support-sub">Search our docs, browse by category, or contact us directly.</p>
          <div className="support-search">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input
              className="support-search-input"
              placeholder="Search help articles… e.g. 'dynamic QR', 'billing', 'install'"
              value={search}
              onChange={e => { setSearch(e.target.value); setActiveCat('all') }}
            />
            {search && <button onClick={() => setSearch('')} style={{background:'none',border:'none',cursor:'pointer',color:'var(--muted)',fontSize:20,lineHeight:1}}>×</button>}
          </div>
        </div>
      </section>

      <div className="container support-body">
        {!search && (
          <>
            <section className="support-section">
              <h2 className="support-section-title support-title-with-icon">
                <Icon name="star" size={20} strokeWidth={2} className="title-icon-accent" />
                Popular articles
              </h2>
              <div className="articles-grid">
                {popular.map(a => (
                  <button key={a.id} className="article-card" onClick={() => setOpenArticle(a)}>
                    <div className="article-cat"><CatLabel catId={a.cat} /></div>
                    <div className="article-title">{a.title}</div>
                    <div className="article-time"><ReadTime time={a.time} /></div>
                  </button>
                ))}
              </div>
            </section>

            <section className="support-section">
              <h2 className="support-section-title">Browse by category</h2>
              <div className="cats-grid">
                {CATEGORIES.map(c => {
                  const count = ARTICLES.filter(a => a.cat === c.id).length
                  return (
                    <button key={c.id} className={`cat-card ${activeCat===c.id?'active':''}`}
                      onClick={() => setActiveCat(activeCat===c.id?'all':c.id)}>
                      <div className="cat-icon">
                        <Icon name={c.icon} size={26} strokeWidth={1.75} />
                      </div>
                      <div className="cat-label">{c.label}</div>
                      <div className="cat-count">{count} articles</div>
                    </button>
                  )
                })}
              </div>
            </section>
          </>
        )}

        {(search || activeCat !== 'all') && (
          <section className="support-section">
            <h2 className="support-section-title">
              {search ? `Results for "${search}"` : CATEGORIES.find(c=>c.id===activeCat)?.label}
              <span style={{fontWeight:400,fontSize:14,color:'var(--muted)',marginLeft:8}}>— {filtered.length} article{filtered.length !== 1?'s':''}</span>
            </h2>
            {filtered.length === 0 ? (
              <div className="support-empty">
                <div className="support-empty-icon">
                  <Icon name="search" size={40} strokeWidth={1.5} />
                </div>
                <p>No results found for "{search}". Try a different search or contact us below.</p>
              </div>
            ) : (
              <div className="articles-list">
                {filtered.map(a => (
                  <button key={a.id} className="article-list-item" onClick={() => setOpenArticle(a)}>
                    <div className="ali-left">
                      <div className="ali-cat"><CatLabel catId={a.cat} /></div>
                      <div className="ali-title">{a.title}</div>
                    </div>
                    <div className="ali-time"><ReadTime time={a.time} /></div>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="9 18 15 12 9 6"/></svg>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        <section className="support-section contact-section">
          <div className="contact-grid">
            <div className="contact-info">
              <h2 className="support-section-title" style={{marginBottom:16}}>Still need help?</h2>
              <p style={{fontSize:15,color:'var(--ink-3)',lineHeight:1.7,marginBottom:24}}>
                Can't find what you're looking for? Our team is here to help.
                We typically respond within 24 hours.
              </p>
              <div className="contact-channels">
                <div className="contact-channel">
                  <div className="cc-icon"><Icon name="mail" size={20} strokeWidth={1.75} /></div>
                  <div>
                    <div className="cc-label">Email Support</div>
                    <div className="cc-val">support@qrwave.app</div>
                  </div>
                </div>
                <div className="contact-channel">
                  <div className="cc-icon"><Icon name="send" size={20} strokeWidth={1.75} /></div>
                  <div>
                    <div className="cc-label">Twitter / X</div>
                    <div className="cc-val">@qrwaveapp</div>
                  </div>
                </div>
                <div className="contact-channel">
                  <div className="cc-icon"><Icon name="clock" size={20} strokeWidth={1.75} /></div>
                  <div>
                    <div className="cc-label">Response time</div>
                    <div className="cc-val">Within 24 hours</div>
                  </div>
                </div>
              </div>
            </div>

            <form className="contact-form card" onSubmit={handleContact}>
              <h3 style={{fontFamily:'var(--font-display)',fontSize:18,fontWeight:700,marginBottom:20}}>Send us a message</h3>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:12}}>
                <div>
                  <label className="label">Name *</label>
                  <input className="input" placeholder="Your name"
                    value={contactForm.name}
                    onChange={e=>setContactForm(f=>({...f,name:e.target.value}))} />
                </div>
                <div>
                  <label className="label">Email *</label>
                  <input className="input" type="email" placeholder="you@email.com"
                    value={contactForm.email}
                    onChange={e=>setContactForm(f=>({...f,email:e.target.value}))} />
                </div>
              </div>
              <div style={{marginBottom:12}}>
                <label className="label">Subject</label>
                <input className="input" placeholder="What's this about?"
                  value={contactForm.subject}
                  onChange={e=>setContactForm(f=>({...f,subject:e.target.value}))} />
              </div>
              <div style={{marginBottom:18}}>
                <label className="label">Message *</label>
                <textarea className="input" rows={5}
                  placeholder="Describe your issue or question in detail…"
                  style={{resize:'vertical',minHeight:100}}
                  value={contactForm.message}
                  onChange={e=>setContactForm(f=>({...f,message:e.target.value}))} />
              </div>
              <button type="submit" className="btn btn-primary" style={{width:'100%',justifyContent:'center'}} disabled={sending}>
                {sending ? (
                  <><div className="send-spinner" /> Sending…</>
                ) : (
                  <><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg> Send Message</>
                )}
              </button>
            </form>
          </div>
        </section>
      </div>

      {openArticle && (
        <div className="modal-overlay" onClick={() => setOpenArticle(null)}>
          <div className="modal-box article-modal" onClick={e => e.stopPropagation()}>
            <div className="article-modal-cat">
              <CatLabel catId={openArticle.cat} />
              <span className="article-modal-sep">·</span>
              <ReadTime time={openArticle.time} />
            </div>
            <h2 className="article-modal-title">{openArticle.title}</h2>
            <div className="article-modal-divider" />
            <p className="article-modal-body">{openArticle.content}</p>
            <div style={{display:'flex',justifyContent:'flex-end',marginTop:24}}>
              <button className="btn btn-outline btn-sm" onClick={() => setOpenArticle(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
