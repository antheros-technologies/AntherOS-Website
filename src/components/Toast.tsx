import { useEffect, useRef, useState } from 'react';
import { TOAST_EVENT } from '../lib/toast';

/** Global, screen-reader friendly status toast. */
export default function Toast() {
  const [message, setMessage] = useState('');
  const [visible, setVisible] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const onToast = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (typeof detail !== 'string' || !detail) return;
      setMessage(detail);
      setVisible(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setVisible(false), 2600);
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => {
      window.removeEventListener(TOAST_EVENT, onToast);
      window.clearTimeout(timer.current);
    };
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={`hud-toast pointer-events-none fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] left-1/2 z-[110] w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 lg:bottom-6 ${
        visible ? 'hud-toast--visible' : ''
      }`}
    >
      {message}
    </div>
  );
}
