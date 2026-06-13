import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import './NotFound.css'

export default function NotFound() {
  const navigate = useNavigate()
  return (
    <div className="notfound-page page-enter">
      <div className="notfound-content">
        <div className="notfound-code">404</div>
        <div className="notfound-icon">
          <Icon name="search" size={48} strokeWidth={1.5} />
        </div>
        <h1 className="notfound-title">Page not found</h1>
        <p className="notfound-desc">
          Looks like this page doesn't exist — or maybe the QR code led you astray.
        </p>
        <div className="notfound-actions">
          <Link to="/" className="btn btn-primary btn-lg">Go Home</Link>
          <button className="btn btn-outline btn-lg" onClick={() => navigate(-1)}>Go Back</button>
        </div>
      </div>
    </div>
  )
}
