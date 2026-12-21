import React, { useEffect, useState } from 'react';

const STORAGE_KEY = 'bsdo_cookie_consent_v1';

function readChoice() {
  try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
}

export function openCookieSettings() {
  window.dispatchEvent(new Event('bsdo:cookie-settings'));
}

export default function CookieConsent() {
  const [choice, setChoice] = useState(readChoice);
  const [analytics, setAnalytics] = useState(false);

  useEffect(() => {
    const reopen = () => setChoice(null);
    window.addEventListener('bsdo:cookie-settings', reopen);
    return () => window.removeEventListener('bsdo:cookie-settings', reopen);
  }, []);

  const save = (allowAnalytics) => {
    const value = JSON.stringify({ necessary: true, analytics: allowAnalytics, savedAt: new Date().toISOString() });
    try { localStorage.setItem(STORAGE_KEY, value); } catch { /* consent UI remains usable for this visit */ }
    setChoice(value);
  };

  if (choice) return null;
  return <section className="cookie-consent" role="dialog" aria-modal="false" aria-labelledby="cookie-title" aria-describedby="cookie-description">
    <div>
      <h2 id="cookie-title">Your privacy choices</h2>
      <p id="cookie-description">Necessary browser storage keeps account features working. No analytics software is currently configured, so this preference does not start tracking. If analytics are introduced, we will update the notice and ask for consent again before tracking. Your choice is saved on this device. <a href="/legal/cookies">Cookie policy</a> · <a href="/legal/privacy">Privacy policy</a></p>
      <label className="cookie-optional"><input type="checkbox" checked={analytics} onChange={e => setAnalytics(e.target.checked)} /> Allow optional analytics</label>
    </div>
    <div className="cookie-actions">
      <button type="button" className="btn secondary" onClick={() => save(false)}>Necessary only</button>
      <button type="button" className="btn" onClick={() => save(analytics)}>Save choice</button>
    </div>
  </section>;
}
