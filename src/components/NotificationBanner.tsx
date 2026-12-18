import { useEffect, useState } from 'react';
import { getMessagingApp } from '../lib/firebase';
import HudButton from './ui/HudButton';
import HudPanel from './ui/HudPanel';
import { BellIcon, CloseIcon } from './ui/icons';

/** FCM push opt-in banner (ported from the original homepage). */
export default function NotificationBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const dismissed = localStorage.getItem('antherNotificationDismissed');
    if ('Notification' in window && Notification.permission === 'default' && !dismissed) {
      const timer = window.setTimeout(() => setVisible(true), 2000);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    setVisible(false);
    localStorage.setItem('antherNotificationDismissed', 'true');
  };

  const allow = async () => {
    setVisible(false);
    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        const { getMessaging, getToken } = await import('firebase/messaging');
        const messaging = getMessaging(getMessagingApp());
        // Replace the string below with your Web Push certificate VAPID key from Firebase Console -> Cloud Messaging
        const token = await getToken(messaging, {
          vapidKey: 'YOUR_PUBLIC_VAPID_KEY_FROM_FIREBASE',
        });
        if (token) {
          console.log('FCM Device Token:', token);
          await fetch('/api/save-subscription-token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token }),
          });
        }
      }
    } catch (error) {
      console.error('Error subscribing to push notifications:', error);
    }
  };

  return (
    <HudPanel
      tone="cyan"
      role="region"
      aria-label="Enable system alerts"
      className="fixed left-3 right-3 bottom-[calc(5.4rem+env(safe-area-inset-bottom))] z-50 max-w-sm shadow-2xl sm:left-auto sm:right-5 sm:w-[calc(100vw-2.5rem)] lg:bottom-5"
      innerClassName="relative p-4 sm:p-5"
    >
      <button
        type="button"
        aria-label="Dismiss alerts prompt"
        onClick={dismiss}
        className="hud-icon-btn hud-icon-btn--sm absolute right-2.5 top-2.5"
      >
        <CloseIcon className="h-3.5 w-3.5" />
      </button>
      <div className="flex items-start gap-3.5 pr-7">
        <span className="hud-icon-tile" data-tone="cyan">
          <BellIcon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h4 className="text-sm font-bold text-white mb-1">Enable System Alerts?</h4>
          <p className="text-xs text-slate-400 leading-relaxed mb-4">
            Get instant push notifications for new AntherOS ISO releases, security patches, and kernel optimization updates.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <HudButton type="button" variant="primary" size="sm" onClick={allow}>
              Allow
            </HudButton>
            <HudButton type="button" variant="secondary" size="sm" onClick={dismiss}>
              No Thanks
            </HudButton>
          </div>
        </div>
      </div>
    </HudPanel>
  );
}
