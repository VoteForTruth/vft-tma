import './polyfills';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import './styles.css';
import App from './App';
import { detectLang } from './i18n';
import { AppProviders } from './providers/AppProviders';
import { navigate, parseRoute } from './router';
import { initTelegram } from './telegram';

const launch = initTelegram();

// t.me/<bot>?startapp=<address> opens a statement directly. Telegram passes
// its launch parameters in the hash (#tgWebAppData=…), so the hash is never
// empty here: only an app route (#/…) means the user is already somewhere.
if (launch.startParam && !window.location.hash.startsWith('#/')) {
  navigate({ name: 'statement', address: launch.startParam });
} else {
  // a shared web link (app.votefortruth.org/#/s/<address>) opened in a fresh tab: put the
  // feed under it, so "back" leads to the feed and not out of the app (the
  // logo leads to the landing)
  const start = parseRoute(window.location.hash);
  if (start.name !== 'feed' && window.history.length <= 1) {
    window.history.replaceState(null, '', '#/');
    navigate(start);
  }
}

const lang = detectLang(launch.languageCode);
document.documentElement.lang = lang;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders lang={lang}>
      <App inTelegram={launch.inTelegram} />
    </AppProviders>
  </StrictMode>,
);
