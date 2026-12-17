import ReactDOM from 'react-dom';
import { HelmetProvider } from 'react-helmet-async';
import { BrowserRouter } from 'react-router-dom';

import 'nprogress/nprogress.css';
import App from 'src/app';
import { SidebarProvider } from 'src/contexts/sidebarContext';
import * as serviceWorker from 'src/serviceWorker';

const originalFetch = window.fetch;
let refreshPromise: Promise<Response> | null = null;

window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const url = typeof input === 'string' ? input : input instanceof Request ? input.url : input.toString();
  const isApiCall = url.startsWith('/api/') || url.includes('/api/');
  const isAuthEndpoint = url.includes('/api/login');

  const response = await originalFetch(input, {
    ...init,
    credentials: init?.credentials ?? (isApiCall ? 'include' : undefined),
  });

  if (response.status === 401 && isApiCall && !isAuthEndpoint) {
    if (!refreshPromise) {
      refreshPromise = originalFetch('/api/login/refresh', {
        method: 'POST',
        credentials: 'include',
      }).finally(() => {
        refreshPromise = null;
      });
    }

    const refreshRes = await refreshPromise;
    if (refreshRes.ok) {
      return originalFetch(input, {
        ...init,
        credentials: init?.credentials ?? 'include',
      });
    }

    localStorage.removeItem('user');
    if (window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
  }

  return response;
};

ReactDOM.render(
  <HelmetProvider>
    <SidebarProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </SidebarProvider>
  </HelmetProvider>,
  document.getElementById('root')
);

serviceWorker.unregister();
