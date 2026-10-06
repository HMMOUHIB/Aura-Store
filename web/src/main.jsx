import React from 'react';
import ReactDOM from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LazyMotion, MotionConfig } from 'motion/react';

import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/jetbrains-mono/index.css';
import '@fontsource/instrument-serif/400-italic.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/ui.css';
import './styles/effects.css';

import { router } from './router.jsx';
import { SessionProvider } from './state/session.jsx';
import { UIProvider } from './state/ui.jsx';
import { CartProvider } from './state/cart.jsx';
import { WishlistProvider } from './state/wishlist.jsx';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (n, err) => n < 2 && !(err?.status >= 400 && err?.status < 500),
      refetchOnWindowFocus: false,
    },
  },
});

const loadFeatures = () => import('./motion/features.js').then((r) => r.default);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <LazyMotion features={loadFeatures} strict>
        <MotionConfig reducedMotion="user">
          <SessionProvider>
            <UIProvider>
              <CartProvider>
                <WishlistProvider>
                  <RouterProvider router={router} />
                </WishlistProvider>
              </CartProvider>
            </UIProvider>
          </SessionProvider>
        </MotionConfig>
      </LazyMotion>
    </QueryClientProvider>
  </React.StrictMode>,
);
