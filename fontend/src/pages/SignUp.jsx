import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Icon } from '../components/Icon'
import './Auth.css'

export default function SignUp() {
  const { signUp, signInWithGoogle } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name:'', email:'', password:'', confirm:'' })
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [showPass, setShowPass] = useState(false)

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Full name is required'
    if (!form.email) e.email = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email'
    if (!form.password) e.password = 'Password is required'
    else if (form.password.length < 6) e.password = 'At least 6 characters'
    if (form.password !== form.confirm) e.confirm = 'Passwords do not match'
    return e
  }

  const handleSubmit = async (ev) => {
    ev.preventDefault()
    const e = validate(); setErrors(e)
    if (Object.keys(e).length) return
    setLoading(true)
    try {
      await signUp({ name: form.name, email: form.email, password: form.password })
      toast('Account created! Welcome to QR Wave', 'success')
      navigate('/dashboard')
    } catch (err) { toast(err.message, 'error') }
    finally { setLoading(false) }
  }

  const handleGoogle = async () => {
    setGoogleLoading(true)
    try {
      await signInWithGoogle()
      toast('Signed in with Google!', 'success')
      navigate('/dashboard')
    } catch { toast('Google sign-in failed', 'error') }
    finally { setGoogleLoading(false) }
  }

  const strength = () => {
    const p = form.password
    if (!p) return 0
    let s = 0
    if (p.length >= 6) s++
    if (p.length >= 10) s++
    if (/[A-Z]/.test(p)) s++
    if (/[0-9]/.test(p)) s++
    if (/[^A-Za-z0-9]/.test(p)) s++
    return Math.min(s, 4)
  }
  const strengthLabels = ['','Weak','Fair','Good','Strong']
  const strengthColors = ['','#EF4444','#F59E0B','#3B82F6','#10B981']
  const s = strength()

  return (
    <div className="auth-page page-enter">
      <div className="auth-card">
        <div className="auth-logo">
          <div className="auth-logo-icon">
            <svg viewBox="0 0 22 22" fill="none">
              <rect x="2" y="2" width="7" height="7" rx="1.5" fill="white"/>
              <rect x="13" y="2" width="7" height="7" rx="1.5" fill="white"/>
              <rect x="2" y="13" width="7" height="7" rx="1.5" fill="white"/>
              <rect x="13" y="14" width="3" height="3" rx=".5" fill="white"/>
              <rect x="18" y="19" width="2" height="2" rx=".4" fill="white"/>
            </svg>
          </div>
          <span className="auth-logo-text">QR<span>Wave</span></span>
        </div>

        <div className="auth-header">
          <h1>Create your account</h1>
          <p>Free forever. No credit card required.</p>
        </div>

        <button className="btn btn-google auth-google" onClick={handleGoogle} disabled={googleLoading}>
          {googleLoading ? <div className="auth-spinner" /> : (
            <svg width="18" height="18" viewBox="0 0 48 48">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.31-8.16 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
            </svg>
          )}
          {googleLoading ? 'Creating account…' : 'Continue with Google'}
        </button>

        <div className="divider-text">or create with email</div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-field">
            <label className="label">Full Name</label>
            <input className={`input ${errors.name ? 'input-error' : ''}`}
              type="text" placeholder="Your full name"
              value={form.name}
              onChange={e => { setForm(f=>({...f,name:e.target.value})); setErrors(x=>({...x,name:''})) }} />
            {errors.name && <div className="field-error">{errors.name}</div>}
          </div>
          <div className="auth-field">
            <label className="label">Email</label>
            <input className={`input ${errors.email ? 'input-error' : ''}`}
              type="email" placeholder="you@email.com"
              value={form.email}
              onChange={e => { setForm(f=>({...f,email:e.target.value})); setErrors(x=>({...x,email:''})) }} />
            {errors.email && <div className="field-error">{errors.email}</div>}
          </div>
          <div className="auth-field">
            <label className="label">Password</label>
            <div className="input-wrap">
              <input className={`input ${errors.password ? 'input-error' : ''}`}
                type={showPass ? 'text' : 'password'} placeholder="Min. 6 characters"
                value={form.password}
                onChange={e => { setForm(f=>({...f,password:e.target.value})); setErrors(x=>({...x,password:''})) }} />
              <button type="button" className="pass-toggle" onClick={() => setShowPass(s=>!s)} aria-label={showPass ? 'Hide password' : 'Show password'}>
                <Icon name={showPass ? 'eye-off' : 'eye'} size={18} strokeWidth={2} />
              </button>
            </div>
            {form.password && (
              <div className="strength-bar">
                <div className="strength-track">
                  <div className="strength-fill" style={{width:`${s*25}%`, background: strengthColors[s]}} />
                </div>
                <span style={{color: strengthColors[s]}}>{strengthLabels[s]}</span>
              </div>
            )}
            {errors.password && <div className="field-error">{errors.password}</div>}
          </div>
          <div className="auth-field">
            <label className="label">Confirm Password</label>
            <input className={`input ${errors.confirm ? 'input-error' : ''}`}
              type="password" placeholder="Repeat your password"
              value={form.confirm}
              onChange={e => { setForm(f=>({...f,confirm:e.target.value})); setErrors(x=>({...x,confirm:''})) }} />
            {errors.confirm && <div className="field-error">{errors.confirm}</div>}
          </div>
          <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
            {loading ? <><div className="auth-spinner white" /> Creating account…</> : 'Create Free Account'}
          </button>
        </form>

        <p className="auth-switch">Already have an account? <Link to="/signin">Sign in</Link></p>
      </div>
    </div>
  )
}
