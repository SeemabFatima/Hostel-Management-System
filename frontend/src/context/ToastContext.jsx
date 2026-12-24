import { createContext, useCallback, useContext, useState } from 'react';

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const show = useCallback((text, type = 'ok') => {
    setToast({ text, type, id: Date.now() });
    setTimeout(() => setToast(t => (t && Date.now() - t.id >= 3900 ? null : t)), 4000);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && <div className={`toast ${toast.type}`} role="status" aria-live="polite">{toast.text}</div>}
    </ToastContext.Provider>
  );
}
