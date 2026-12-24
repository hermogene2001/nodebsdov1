const ANDROID_APK_URL = 'https://github.com/hermogene2001/nodebsdov1/releases/download/v1.0.0/bsdosale-v1.0.0.apk';

export default function AppDownload() {
  return (
    <div className="footer-app-download">
      <div className="footer-app-copy">
        <span className="footer-label">GET THE MOBILE APP</span>
        <h2>Shop BSDO Sale on your phone</h2>
        <p>Live deals, orders, and seller tools straight from bsdosale.store.</p>
      </div>
      <div className="footer-app-actions">
        <a
          className="app-store-btn"
          href={ANDROID_APK_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 9h12v8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9zm-1.5 0A1.5 1.5 0 0 0 3 10.5v4A1.5 1.5 0 0 0 6 15v-4A1.5 1.5 0 0 0 4.5 9zm15 0a1.5 1.5 0 0 0-1.5 1.5v4a1.5 1.5 0 0 0 3 0v-4A1.5 1.5 0 0 0 19.5 9zM8.5 22a1 1 0 0 0 2 0v-2h-2v2zm5 0a1 1 0 0 0 2 0v-2h-2v2zM8 3.7l-.8-1.4a.4.4 0 0 1 .7-.4L9 3.3a6.4 6.4 0 0 1 6 0l1.1-1.4a.4.4 0 0 1 .7.4L16 3.7A5 5 0 0 1 17 6H7a5 5 0 0 1 1-2.3zM9.5 6a.8.8 0 1 0 0-1.6.8.8 0 0 0 0 1.6zm5 0a.8.8 0 1 0 0-1.6.8.8 0 0 0 0 1.6z"/>
          </svg>
          <span>
            <small>DOWNLOAD FOR</small>
            <strong>Android APK</strong>
          </span>
        </a>
        <span className="app-store-btn is-soon" aria-disabled="true" title="iOS app coming soon">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M16.4 12.6c0-2.2 1.8-3.3 1.9-3.4-1.1-1.6-2.7-1.8-3.3-1.8-1.4-.1-2.7.8-3.4.8-.7 0-1.8-.8-3-.8-1.5 0-2.9.9-3.7 2.2-1.6 2.7-.4 6.8 1.1 9 .7 1.1 1.6 2.3 2.8 2.2 1.1 0 1.5-.7 2.8-.7 1.3 0 1.7.7 2.8.7 1.2 0 2-1.1 2.7-2.2.8-1.2 1.2-2.4 1.2-2.5-.1 0-2.3-.9-2.3-3.5zM14.2 6.1c.6-.7 1-1.7.9-2.7-.9 0-2 .6-2.6 1.3-.6.7-1.1 1.7-.9 2.7 1 .1 2-.5 2.6-1.3z"/>
          </svg>
          <span>
            <small>COMING SOON</small>
            <strong>iPhone &amp; iPad</strong>
          </span>
        </span>
      </div>
    </div>
  );
}
