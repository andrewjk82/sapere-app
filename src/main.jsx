import './utils/polyfills'
import { applyTabletViewport } from './utils/tabletViewport'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AuthProvider } from './context/AuthContext'
import { ProfileProvider } from './context/ProfileContext'
import { ToastProvider } from './context/ToastContext'
import { AdminFeedProvider } from './context/AdminFeedContext'
import { StudyTimerProvider } from './context/StudyTimerContext'
import { attemptAutoReload } from './utils/crashRecovery'
import './utils/katexGlobal'
import './index.css'
import App from './App.jsx'
import OfflineNotice from './components/OfflineNotice'
import { workerUrl } from './utils/offlineAccess'
import ErrorBoundary from './components/ErrorBoundary'

// ErrorBoundary (components/ErrorBoundary.jsx) only catches errors thrown
// during React's render/commit phase. A known crash signature — a stale
// code-split chunk after a deploy, or Firestore's persistent-cache
// "INTERNAL ASSERTION FAILED" / storage-quota error — can instead surface
// as an event-handler throw or a rejected promise (e.g. deep inside the
// Firestore SDK's async IndexedDB layer, which some Android WebViews /
// Samsung Internet builds are known to be flaky with). Neither of those
// reaches a React ErrorBoundary, so without this the page goes silently,
// permanently blank with no recovery UI at all. Mirror the same
// auto-reload-once handling here so those cases self-heal the same way.
window.addEventListener('error', (event) => {
  attemptAutoReload(event?.error?.message || event?.message);
});
window.addEventListener('unhandledrejection', (event) => {
  attemptAutoReload(event?.reason?.message || event?.reason);
});

applyTabletViewport()
createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* Last resort: a crash outside the page boundaries (sidebar, pop-ups, providers) showed a blank white screen;
        this shows the error and a Reload button instead. */}
    <ErrorBoundary>
    <AuthProvider>
      <ProfileProvider>
        <StudyTimerProvider>
        <ToastProvider>
          <AdminFeedProvider>
            <App />
            <OfflineNotice />
          </AdminFeedProvider>
        </ToastProvider>
        </StudyTimerProvider>
      </ProfileProvider>
    </AuthProvider>
    </ErrorBoundary>
  </StrictMode>,
)

// Register Service Worker for PWA
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(workerUrl(), { updateViaCache: 'none' })
      .then(registration => registration.update())
      .catch(err => {
        console.log('SW registration failed: ', err);
      });
  });
}
