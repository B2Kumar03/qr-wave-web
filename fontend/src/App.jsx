import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Home from './pages/Home'
import SignIn from './pages/SignIn'
import SignUp from './pages/SignUp'
import Dashboard from './pages/Dashboard'
import Editor from './pages/Editor'
import History from './pages/History'
import Pricing from './pages/Pricing'
import Support from './pages/Support'
import NotFound from './pages/NotFound'
import './index.css'

// Scroll to top on every route change
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()
  if (loading) return (
    <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'80vh',flexDirection:'column',gap:12}}>
      <div style={{width:32,height:32,borderRadius:'50%',border:'3px solid var(--blue-light)',borderTopColor:'var(--blue)',animation:'spin .65s linear infinite'}}/>
      <span style={{fontSize:14,color:'var(--muted)',fontFamily:'var(--font-display)'}}>Loading…</span>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
  return isAuthenticated ? children : <Navigate to="/signin" replace />
}

// Pages that show footer
const WITH_FOOTER = ['/', '/pricing', '/support']

function AppRoutes() {
  const { pathname } = useLocation()
  const showFooter = WITH_FOOTER.includes(pathname) || pathname === '/'

  return (
    <>
      <ScrollToTop />
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/signin" element={<SignIn />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/support" element={<Support />} />
        <Route path="/editor" element={<Editor />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/history" element={<ProtectedRoute><History /></ProtectedRoute>} />
        <Route path="/privacy" element={<Navigate to="/support" replace />} />
        <Route path="/terms"   element={<Navigate to="/support" replace />} />
        <Route path="/cookies" element={<Navigate to="/support" replace />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {showFooter && <Footer />}
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
