import { createContext, useContext, useState, useCallback } from 'react'
import { Icon } from '../components/Icon'

const ToastContext = createContext(null)

const TOAST_ICONS = { success: 'check', error: 'x', info: 'info' }

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const addToast = useCallback((message, type = 'info', duration = 3000) => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, message, type }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), duration)
  }, [])

  return (
    <ToastContext.Provider value={{ toast: addToast }}>
      {children}
      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className={`toast-item toast-${t.type}`}>
            <Icon name={TOAST_ICONS[t.type]} size={16} strokeWidth={2.5} className="toast-icon" />
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
