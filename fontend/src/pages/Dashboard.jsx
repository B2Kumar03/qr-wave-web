import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Icon } from '../components/Icon'
import './Dashboard.css'

const QUICK_LINKS = [
  { to:'/editor', icon:'pencil', label:'Create QR', desc:'Open the full editor', color:'var(--blue-light)', accent:'var(--blue)' },
  { to:'/history', icon:'folder', label:'My Library', desc:'Browse saved QR codes', color:'#F0FDF4', accent:'var(--success)' },
  { to:'/pricing', icon:'zap', label:'Upgrade Plan', desc:'Unlock Pro features', color:'#FFF7ED', accent:'#F59E0B' },
  { to:'/support', icon:'message-circle', label:'Get Help', desc:'Docs & support', color:'#FDF4FF', accent:'#A21CAF' },
]

export default function Dashboard() {
  const { user } = useAuth()
  const history = user?.qrHistory || []
  const totalScans = history.reduce((a, b) => a + (b.scans || 0), 0)
  const recentHistory = history.slice(0, 5)
  const now = new Date()
  const thisMonth = history.filter(h => {
    const d = new Date(h.createdAt)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  })

  const STATS = [
    { label: 'Total QRs Created', value: history.length, icon: 'qr-code', color: 'var(--blue-light)', accent: 'var(--blue)' },
    { label: 'Total Scans', value: totalScans, icon: 'bar-chart', color: '#F0FDF4', accent: 'var(--success)' },
    { label: 'This Month', value: thisMonth.length, icon: 'calendar', color: '#FFF7ED', accent: '#F59E0B' },
    { label: 'Plan', value: user?.plan === 'pro' ? 'Pro' : 'Free', icon: 'tag', color: '#FDF4FF', accent: '#A21CAF', pro: user?.plan === 'pro' },
  ]

  const formatDate = (iso) => {
    const d = new Date(iso)
    return d.toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })
  }

  return (
    <div className="dashboard page-enter">
      <div className="container">
        <div className="dash-welcome">
          <div className="dash-avatar">
            <img src={user?.avatar} alt={user?.name} />
          </div>
          <div>
            <h1 className="dash-greeting">Welcome back, {user?.name?.split(' ')[0]}</h1>
            <p className="dash-sub">
              {user?.email}
              <span className="dash-plan-sep">·</span>
              {user?.plan === 'pro' ? (
                <span className="dash-plan-label"><Icon name="zap" size={14} /> Pro Plan</span>
              ) : (
                <span className="dash-plan-label"><Icon name="circle" size={14} /> Free Plan</span>
              )}
            </p>
          </div>
          {user?.plan !== 'pro' && (
            <Link to="/pricing" className="btn btn-primary btn-sm dash-upgrade-btn">
              <Icon name="zap" size={15} />
              Upgrade to Pro
            </Link>
          )}
        </div>

        <div className="dash-stats">
          {STATS.map(s => (
            <div key={s.label} className="dash-stat-card" style={{background:s.color}}>
              <div className="dash-stat-icon" style={{color:s.accent}}>
                <Icon name={s.icon} size={24} strokeWidth={1.75} />
              </div>
              <div className="dash-stat-val" style={{color:s.accent}}>
                {s.value}
                {s.pro && <Icon name="sparkles" size={16} className="dash-pro-sparkle" />}
              </div>
              <div className="dash-stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="dash-grid">
          <div>
            <div className="dash-section-title">Quick Actions</div>
            <div className="quick-links">
              {QUICK_LINKS.map(q => (
                <Link key={q.to} to={q.to} className="quick-link-card"
                  style={{'--ql-bg':q.color,'--ql-accent':q.accent}}>
                  <div className="ql-icon" style={{color:q.accent}}>
                    <Icon name={q.icon} size={22} strokeWidth={1.75} />
                  </div>
                  <div>
                    <div className="ql-label">{q.label}</div>
                    <div className="ql-desc">{q.desc}</div>
                  </div>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginLeft:'auto',color:'var(--muted)'}}><polyline points="9 18 15 12 9 6"/></svg>
                </Link>
              ))}
            </div>
          </div>

          <div>
            <div className="dash-section-title" style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
              Recent QR Codes
              <Link to="/history" className="dash-see-all">See all</Link>
            </div>
            {recentHistory.length === 0 ? (
              <div className="dash-empty">
                <div className="dash-empty-icon">
                  <Icon name="qr-code" size={36} strokeWidth={1.5} />
                </div>
                <div className="dash-empty-title">No QR codes yet</div>
                <p>Create your first QR code in the editor</p>
                <Link to="/editor" className="btn btn-primary btn-sm">Open Editor</Link>
              </div>
            ) : (
              <div className="recent-list">
                {recentHistory.map(h => (
                  <div key={h.id} className="recent-item">
                    <div className="recent-thumb">
                      {h.dataUrl
                        ? <img src={h.dataUrl} alt="QR" />
                        : <div className="recent-thumb-ph"><Icon name="qr-code" size={20} /></div>
                      }
                    </div>
                    <div className="recent-info">
                      <div className="recent-label">{h.label || h.data?.slice(0,40) || 'QR Code'}</div>
                      <div className="recent-meta">
                        <span className="badge badge-gray">{h.type?.toUpperCase()}</span>
                        <span style={{fontSize:12,color:'var(--muted)'}}>{formatDate(h.createdAt)}</span>
                      </div>
                    </div>
                    <div className="recent-scans">
                      <div style={{fontSize:18,fontWeight:700,color:'var(--blue)'}}>{h.scans||0}</div>
                      <div style={{fontSize:11,color:'var(--muted)'}}>scans</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
