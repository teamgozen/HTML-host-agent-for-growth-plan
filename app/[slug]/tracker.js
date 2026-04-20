'use client';

import { useEffect, useRef } from 'react';

const HEARTBEAT_INTERVAL = 30_000; // 30 seconds

function generateSessionId() {
  return (
    Date.now().toString(36) +
    '-' +
    Math.random().toString(36).substring(2, 10)
  );
}

export default function Tracker({ slug }) {
  const sessionIdRef = useRef(null);
  const activeTimeRef = useRef(0);
  const lastTickRef = useRef(Date.now());
  const visibleRef = useRef(true);
  const heartbeatRef = useRef(null);
  const tickRef = useRef(null);

  useEffect(() => {
    const sessionId = generateSessionId();
    sessionIdRef.current = sessionId;

    const send = (eventType) => {
      const payload = {
        slug,
        sessionId,
        eventType,
        timeOnPage: Math.round(activeTimeRef.current / 1000),
      };
      if (eventType === 'leave') {
        const blob = new Blob([JSON.stringify(payload)], {
          type: 'application/json',
        });
        navigator.sendBeacon('/api/track', blob);
      } else {
        fetch('/api/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          keepalive: true,
        }).catch(() => {});
      }
    };

    send('pageview');

    tickRef.current = setInterval(() => {
      if (visibleRef.current) {
        const now = Date.now();
        activeTimeRef.current += now - lastTickRef.current;
        lastTickRef.current = now;
      }
    }, 1000);

    heartbeatRef.current = setInterval(() => {
      send('heartbeat');
    }, HEARTBEAT_INTERVAL);

    const handleVisibilityChange = () => {
      if (document.hidden) {
        const now = Date.now();
        if (visibleRef.current) {
          activeTimeRef.current += now - lastTickRef.current;
        }
        visibleRef.current = false;
      } else {
        visibleRef.current = true;
        lastTickRef.current = Date.now();
      }
    };

    const handleBeforeUnload = () => {
      send('leave');
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      clearInterval(tickRef.current);
      clearInterval(heartbeatRef.current);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      send('leave');
    };
  }, [slug]);

  return null;
}
