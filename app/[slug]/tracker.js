'use client';

import { useEffect, useRef, useState } from 'react';

const HEARTBEAT_INTERVAL = 30_000;
const POPUP_TRIGGER_SECONDS = 30;
const BOOKING_URL = 'https://calendly.com/ambi-gozen/30min';

function generateSessionId() {
  return (
    Date.now().toString(36) +
    '-' +
    Math.random().toString(36).substring(2, 10)
  );
}

function getScrollPercent() {
  const scrollTop = window.scrollY || document.documentElement.scrollTop;
  const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
  if (docHeight <= 0) return 100;
  return Math.min(100, Math.round((scrollTop / docHeight) * 100));
}

export default function Tracker({ slug }) {
  const sessionIdRef = useRef(null);
  const activeTimeRef = useRef(0);
  const lastTickRef = useRef(Date.now());
  const visibleRef = useRef(true);
  const heartbeatRef = useRef(null);
  const tickRef = useRef(null);
  const maxScrollRef = useRef(0);
  const popupTriggeredRef = useRef(false);

  const [showBooking, setShowBooking] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const sessionId = generateSessionId();
    sessionIdRef.current = sessionId;

    const send = (eventType) => {
      const payload = {
        slug,
        sessionId,
        eventType,
        timeOnPage: Math.round(activeTimeRef.current / 1000),
        scrollPercent: maxScrollRef.current,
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

    const handleScroll = () => {
      const current = getScrollPercent();
      if (current > maxScrollRef.current) {
        maxScrollRef.current = current;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    tickRef.current = setInterval(() => {
      if (visibleRef.current) {
        const now = Date.now();
        activeTimeRef.current += now - lastTickRef.current;
        lastTickRef.current = now;

        const seconds = Math.round(activeTimeRef.current / 1000);
        if (seconds >= POPUP_TRIGGER_SECONDS && !popupTriggeredRef.current) {
          popupTriggeredRef.current = true;
          setShowBooking(true);
        }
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
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      send('leave');
    };
  }, [slug]);

  if (!showBooking || dismissed) return null;

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        .booking-popup-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0,0,0,0.5);
          backdrop-filter: blur(4px);
          z-index: 9998;
          animation: bookFadeIn 0.3s ease;
        }
        .booking-popup {
          position: fixed;
          bottom: 28px;
          right: 28px;
          z-index: 9999;
          width: 380px;
          background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
          border: 1px solid rgba(79,70,229,0.3);
          border-radius: 20px;
          box-shadow: 0 20px 60px rgba(0,0,0,0.5), 0 0 40px rgba(79,70,229,0.15);
          animation: bookSlideUp 0.5s cubic-bezier(0.16,1,0.3,1);
          overflow: hidden;
        }
        @keyframes bookSlideUp {
          from { opacity: 0; transform: translateY(40px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes bookFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .booking-popup-glow {
          position: absolute;
          top: -60px;
          right: -60px;
          width: 160px;
          height: 160px;
          background: rgba(79,70,229,0.25);
          border-radius: 50%;
          filter: blur(60px);
          pointer-events: none;
        }
        .booking-popup-close {
          position: absolute;
          top: 14px;
          right: 14px;
          background: rgba(255,255,255,0.08);
          border: none;
          color: rgba(255,255,255,0.5);
          width: 30px;
          height: 30px;
          border-radius: 50%;
          font-size: 16px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s;
          z-index: 1;
        }
        .booking-popup-close:hover {
          background: rgba(255,255,255,0.15);
          color: #fff;
        }
        .booking-popup-body {
          padding: 32px 28px 28px;
          text-align: center;
          position: relative;
        }
        .booking-popup-emoji {
          font-size: 40px;
          margin-bottom: 14px;
        }
        .booking-popup-title {
          font-size: 20px;
          font-weight: 800;
          color: #fff;
          letter-spacing: -0.5px;
          margin-bottom: 8px;
          line-height: 1.3;
        }
        .booking-popup-desc {
          font-size: 14px;
          color: rgba(255,255,255,0.6);
          line-height: 1.6;
          margin-bottom: 22px;
        }
        .booking-popup-cta {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: linear-gradient(135deg, #1f4acc 0%, #4f46e5 50%, #7c3aed 100%);
          color: #fff;
          border: none;
          border-radius: 14px;
          padding: 14px 32px;
          font-size: 15px;
          font-weight: 700;
          font-family: inherit;
          cursor: pointer;
          text-decoration: none;
          box-shadow: 0 6px 25px rgba(79,70,229,0.4);
          transition: all 0.25s ease;
          width: 100%;
          justify-content: center;
        }
        .booking-popup-cta:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 35px rgba(79,70,229,0.5);
        }
        .booking-popup-later {
          display: block;
          margin-top: 12px;
          background: none;
          border: none;
          color: rgba(255,255,255,0.35);
          font-size: 12px;
          font-family: inherit;
          cursor: pointer;
          transition: color 0.2s;
        }
        .booking-popup-later:hover {
          color: rgba(255,255,255,0.6);
        }
        @media (max-width: 480px) {
          .booking-popup {
            left: 12px;
            right: 12px;
            bottom: 12px;
            width: auto;
          }
        }
      `}} />
      <div className="booking-popup-overlay" onClick={() => setDismissed(true)} />
      <div className="booking-popup">
        <div className="booking-popup-glow" />
        <button className="booking-popup-close" onClick={() => setDismissed(true)}>✕</button>
        <div className="booking-popup-body">
          <div className="booking-popup-emoji"><svg width="44" height="44" viewBox="0 0 24 24" fill="#0A66C2"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg></div>
          <div className="booking-popup-title">Do you want to learn how you can attract high intent leads on LinkedIn?</div>
          <div className="booking-popup-desc">
          </div>
          <a className="booking-popup-cta" href={BOOKING_URL} target="_blank" rel="noopener noreferrer">
            📅 Book a Free Consultation
          </a>
          <button className="booking-popup-later" onClick={() => setDismissed(true)}>
            Maybe later
          </button>
        </div>
      </div>
    </>
  );
}
