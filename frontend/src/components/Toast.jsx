import { useState, useCallback, useRef, useEffect } from 'react';
import { CheckCircle2, XCircle, Info, X } from 'lucide-react';

const ICONS = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
};

const MAX_TOASTS = 3;
const AUTO_DISMISS_MS = 3000;

export function useToast() {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef({});

  const removeToast = useCallback((id) => {
    clearTimeout(timersRef.current[id]);
    delete timersRef.current[id];
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'info') => {
    const id = Date.now();
    setToasts((prev) => {
      const next = [...prev, { id, message, type }];
      // Enforce max visible toasts — remove oldest
      while (next.length > MAX_TOASTS) {
        const oldest = next.shift();
        clearTimeout(timersRef.current[oldest.id]);
        delete timersRef.current[oldest.id];
      }
      return next;
    });
    // Auto-dismiss
    timersRef.current[id] = setTimeout(() => removeToast(id), AUTO_DISMISS_MS);
  }, [removeToast]);

  // Cleanup all timers on unmount
  useEffect(() => {
    return () => {
      Object.values(timersRef.current).forEach(clearTimeout);
    };
  }, []);

  return { toasts, showToast, removeToast };
}

export default function ToastContainer({ toasts, removeToast }) {
  if (toasts.length === 0) return null;

  return (
    <div className="toast-container">
      {toasts.map((t) => {
        const Icon = ICONS[t.type] || Info;
        return (
          <div key={t.id} className={`toast ${t.type}`}>
            <Icon size={20} className={`toast-icon ${t.type}`} />
            <span className="toast-message">{t.message}</span>
            <button className="toast-close" onClick={() => removeToast(t.id)}>
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
