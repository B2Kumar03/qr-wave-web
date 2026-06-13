import { Link } from 'react-router-dom'
import './Footer.css'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand-col">
          <div className="footer-logo">
            <div className="footer-logo-icon">
              <svg viewBox="0 0 22 22" fill="none">
                <rect x="2" y="2" width="7" height="7" rx="1.5" fill="white"/>
                <rect x="13" y="2" width="7" height="7" rx="1.5" fill="white"/>
                <rect x="2" y="13" width="7" height="7" rx="1.5" fill="white"/>
                <rect x="13" y="14" width="3" height="3" rx=".5" fill="white"/>
                <rect x="18" y="19" width="2" height="2" rx=".4" fill="white"/>
              </svg>
            </div>
            <span className="footer-logo-text">QR<span>Wave</span></span>
          </div>
          <p className="footer-tagline">
            The smartest way to generate, track, and share QR codes. Used by 12,000+ creators and teams.
          </p>
          <div className="footer-socials">
            <a href="https://twitter.com" target="_blank" rel="noreferrer" className="social-btn" aria-label="Twitter">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
            </a>
            <a href="https://github.com" target="_blank" rel="noreferrer" className="social-btn" aria-label="GitHub">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/></svg>
            </a>
            <a href="https://linkedin.com" target="_blank" rel="noreferrer" className="social-btn" aria-label="LinkedIn">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
            </a>
          </div>
        </div>

        <div className="footer-links-col">
          <div className="footer-link-group">
            <div className="footer-group-title">Product</div>
            <Link to="/#features">Features</Link>
            <Link to="/editor">QR Editor</Link>
            <Link to="/pricing">Pricing</Link>
            <a href="https://chrome.google.com/webstore" target="_blank" rel="noreferrer">Chrome Extension</a>
          </div>
          <div className="footer-link-group">
            <div className="footer-group-title">Account</div>
            <Link to="/signup">Sign Up Free</Link>
            <Link to="/signin">Sign In</Link>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/history">QR History</Link>
          </div>
          <div className="footer-link-group">
            <div className="footer-group-title">Support</div>
            <Link to="/support">Help Center</Link>
            <Link to="/support">Documentation</Link>
            <Link to="/support">Contact Us</Link>
            <a href="mailto:support@qrwave.app">support@qrwave.app</a>
          </div>
          <div className="footer-link-group">
            <div className="footer-group-title">Legal</div>
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/terms">Terms of Service</Link>
            <Link to="/cookies">Cookie Policy</Link>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <span>© 2025 QR Wave. All rights reserved.</span>
          <span>Made with ♥ for makers and marketers</span>
        </div>
      </div>
    </footer>
  )
}
