import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
import './History.css'

const TYPE_COLORS = {
  url:'var(--blue-light)',text:'#F0FDF4',email:'#FDF4FF',
  phone:'#FFF7ED',wifi:'#EFF6FF',vcard:'#F0FDF4'
}

export default function History() {
  const { user, deleteHistoryItem, clearHistory } = useAuth()
  const { toast } = useToast()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [confirmClear, setConfirmClear] = useState(false)
  const [selected, setSelected] = useState(null)

  const history = user?.qrHistory || []
  const types = ['all', ...new Set(history.map(h => h.type))]

  const filtered = history.filter(h => {
    const matchType = filter === 'all' || h.type === filter
    const matchSearch = !search ||
      h.label?.toLowerCase().includes(search.toLowerCase()) ||
      h.data?.toLowerCase().includes(search.toLowerCase())
    return matchType && matchSearch
  })

  const handleDelete = (id) => {
    deleteHistoryItem(id)
    toast('QR code deleted', 'info')
    if (selected?.id === id) setSelected(null)
  }

  const handleDownload = (item) => {
    if (!item.dataUrl) return
    const a = document.createElement('a')
    a.download = `qrwave-${item.type}-${item.id}.png`
    a.href = item.dataUrl
    a.click()
    toast('Downloaded', 'success')
  }

  const handleClearAll = () => {
    clearHistory()
    toast('History cleared', 'info')
    setConfirmClear(false)
    setSelected(null)
  }

  const formatDate = (iso) => new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  })

  return (
    <div className="history-page page-enter">
      <div className="container">
        {/* Header */}
        <div className="history-header">
          <div>
            <h1 className="history-title">QR History</h1>
            <p className="history-sub">{history.length} QR codes saved to your library</p>
          </div>
          <div className="history-header-actions">
            <Link to="/editor" className="btn btn-primary btn-sm">+ Create New QR</Link>
            {history.length > 0 && (
              <button className="btn btn-ghost btn-sm history-clear-btn" style={{color:'var(--danger)'}}
                onClick={() => setConfirmClear(true)}>
                <Icon name="trash" size={14} />
                Clear All
              </button>
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="history-filters">
          <div className="search-wrap">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input className="search-input" placeholder="Search QR codes…"
              value={search} onChange={e => setSearch(e.target.value)} />
            {search && <button onClick={() => setSearch('')} style={{background:'none',border:'none',cursor:'pointer',color:'var(--muted)',fontSize:18,lineHeight:1}}>×</button>}
          </div>
          <div className="filter-tabs">
            {types.map(t => (
              <button key={t} className={`filter-tab ${filter===t?'active':''}`}
                onClick={() => setFilter(t)}>
                {t === 'all' ? 'All Types' : t.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="history-empty">
            <div className="history-empty-icon">
              <Icon name="inbox" size={48} strokeWidth={1.25} />
            </div>
            <h3>{search || filter !== 'all' ? 'No results found' : 'Your library is empty'}</h3>
            <p>{search || filter !== 'all' ? 'Try a different search or filter' : 'Generate QR codes in the editor — they\'ll appear here automatically'}</p>
            <Link to="/editor" className="btn btn-primary btn-sm">Open Editor</Link>
          </div>
        ) : (
          <div className="history-layout">
            {/* Grid */}
            <div className="history-grid">
              {filtered.map(h => (
                <div key={h.id}
                  className={`history-card ${selected?.id === h.id ? 'selected' : ''}`}
                  onClick={() => setSelected(s => s?.id === h.id ? null : h)}>
                  <div className="hc-thumb" style={{background: TYPE_COLORS[h.type] || 'var(--bg)'}}>
                    {h.dataUrl
                      ? <img src={h.dataUrl} alt="QR" />
                      : <div className="hc-thumb-placeholder"><Icon name="qr-code" size={28} strokeWidth={1.5} /></div>
                    }
                  </div>
                  <div className="hc-body">
                    <div className="hc-type">
                      <span className="badge badge-gray" style={{fontSize:10}}>{h.type?.toUpperCase()}</span>
                      <span style={{fontSize:11,color:'var(--muted)'}}>{new Date(h.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div className="hc-name">{h.label || h.data?.slice(0,36) || 'QR Code'}</div>
                    <div className="hc-data">{h.data?.slice(0,45)}{h.data?.length > 45 ? '…' : ''}</div>
                    <div className="hc-actions">
                      <button className="hc-btn" onClick={e=>{e.stopPropagation();handleDownload(h)}} title="Download">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                        Download
                      </button>
                      <button className="hc-btn danger" onClick={e=>{e.stopPropagation();handleDelete(h.id)}} title="Delete">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Detail panel */}
            {selected && (
              <div className="history-detail">
                <div className="detail-close-row">
                  <div className="detail-title">Details</div>
                  <button onClick={() => setSelected(null)} style={{background:'none',border:'none',cursor:'pointer',color:'var(--muted)',fontSize:20,lineHeight:1}}>×</button>
                </div>
                {selected.dataUrl && (
                  <div className="detail-qr-box">
                    <img src={selected.dataUrl} alt="QR Code" />
                  </div>
                )}
                <div className="detail-info">
                  <div className="detail-row"><span>Type</span><span className="badge badge-blue">{selected.type?.toUpperCase()}</span></div>
                  <div className="detail-row"><span>Label</span><span>{selected.label || '—'}</span></div>
                  <div className="detail-row"><span>Created</span><span>{formatDate(selected.createdAt)}</span></div>
                  <div className="detail-row"><span>Size</span><span>{selected.size}×{selected.size}px</span></div>
                  <div className="detail-row"><span>ECL</span><span>{selected.ecl}</span></div>
                  <div className="detail-row"><span>Scans</span><span style={{color:'var(--blue)',fontWeight:700}}>{selected.scans||0}</span></div>
                </div>
                <div className="detail-data">
                  <div className="label" style={{marginBottom:6}}>Data</div>
                  <div className="detail-data-box">{selected.data}</div>
                </div>
                <div style={{display:'flex',gap:8}}>
                  <button className="btn btn-primary" style={{flex:1,justifyContent:'center'}}
                    onClick={() => handleDownload(selected)}>Download PNG</button>
                  <button className="btn btn-outline" style={{flex:1,justifyContent:'center'}}
                    onClick={() => { handleDelete(selected.id); setSelected(null) }}>Delete</button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Confirm clear modal */}
      {confirmClear && (
        <div className="modal-overlay" onClick={() => setConfirmClear(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-icon-wrap">
              <Icon name="alert-triangle" size={36} strokeWidth={1.5} />
            </div>
            <h3 style={{fontFamily:'var(--font-display)',fontSize:20,fontWeight:800,textAlign:'center',marginBottom:8}}>Clear all history?</h3>
            <p style={{fontSize:14,color:'var(--muted)',textAlign:'center',marginBottom:24}}>
              This will permanently delete all {history.length} QR codes from your library. This cannot be undone.
            </p>
            <div style={{display:'flex',gap:12}}>
              <button className="btn btn-outline" style={{flex:1,justifyContent:'center'}} onClick={() => setConfirmClear(false)}>Cancel</button>
              <button className="btn btn-danger" style={{flex:1,justifyContent:'center'}} onClick={handleClearAll}>Delete All</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
