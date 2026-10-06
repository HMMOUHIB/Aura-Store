import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ROUTER_BASENAME } from './lib/env.js';
import StoreLayout from './layouts/StoreLayout.jsx';
import Home from './pages/Home.jsx';
import RouteError from './pages/RouteError.jsx';

// Pages are split into their own chunks; the homepage ships with the main bundle for first paint.
const page = (loader) => async () => ({ Component: (await loader()).default });

export const router = createBrowserRouter(
  [
    {
      element: <StoreLayout />,
      errorElement: <RouteError />,
      children: [
        { index: true, element: <Home /> },
        { path: 'shop', lazy: page(() => import('./pages/Shop.jsx')) },
        { path: 'shop/:category', lazy: page(() => import('./pages/Shop.jsx')) },
        { path: 'collections', lazy: page(() => import('./pages/Collections.jsx')) },
        { path: 'collections/:slug', lazy: page(() => import('./pages/Shop.jsx')) },
        { path: 'product/:slug', lazy: page(() => import('./pages/Product.jsx')) },
        { path: 'search', lazy: page(() => import('./pages/SearchPage.jsx')) },
        { path: 'wishlist', lazy: page(() => import('./pages/Wishlist.jsx')) },
        { path: 'checkout', lazy: page(() => import('./pages/Checkout.jsx')) },
        { path: 'order/:id', lazy: page(() => import('./pages/OrderConfirmed.jsx')) },
        { path: 'help', lazy: page(() => import('./pages/Help.jsx')) },
        { path: 'about', lazy: page(() => import('./pages/About.jsx')) },
        { path: 'signin', lazy: page(() => import('./pages/auth/SignIn.jsx')) },
        { path: 'signup', lazy: page(() => import('./pages/auth/SignUp.jsx')) },
        { path: 'reset', lazy: page(() => import('./pages/auth/Reset.jsx')) },
        {
          path: 'account',
          lazy: page(() => import('./pages/account/AccountLayout.jsx')),
          children: [
            { index: true, lazy: page(() => import('./pages/account/Overview.jsx')) },
            { path: 'orders', lazy: page(() => import('./pages/account/Orders.jsx')) },
            { path: 'orders/:id', lazy: page(() => import('./pages/account/OrderDetail.jsx')) },
            { path: 'inbox', lazy: page(() => import('./pages/account/Inbox.jsx')) },
            { path: 'settings', lazy: page(() => import('./pages/account/Settings.jsx')) },
            { path: 'wishlist', element: <Navigate to="/wishlist" replace /> },
          ],
        },
        { path: '*', lazy: page(() => import('./pages/NotFound.jsx')) },
      ],
    },
    {
      path: 'admin',
      errorElement: <RouteError />,
      lazy: page(() => import('./admin/AdminLayout.jsx')),
      children: [
        { index: true, lazy: page(() => import('./admin/pages/Overview.jsx')) },
        { path: 'analytics', lazy: page(() => import('./admin/pages/Analytics.jsx')) },
        { path: 'products', lazy: page(() => import('./admin/pages/Products.jsx')) },
        { path: 'products/new', lazy: page(() => import('./admin/pages/ProductEditor.jsx')) },
        { path: 'products/:id', lazy: page(() => import('./admin/pages/ProductEditor.jsx')) },
        { path: 'collections', lazy: page(() => import('./admin/pages/Collections.jsx')) },
        { path: 'orders', lazy: page(() => import('./admin/pages/Orders.jsx')) },
        { path: 'orders/:id', lazy: page(() => import('./admin/pages/OrderDetail.jsx')) },
        { path: 'customers', lazy: page(() => import('./admin/pages/Customers.jsx')) },
        { path: 'customers/:id', lazy: page(() => import('./admin/pages/CustomerDetail.jsx')) },
        { path: 'inventory', lazy: page(() => import('./admin/pages/Inventory.jsx')) },
        { path: 'promotions', lazy: page(() => import('./admin/pages/Promotions.jsx')) },
        { path: 'settings', lazy: page(() => import('./admin/pages/Settings.jsx')) },
        { path: '*', lazy: page(() => import('./admin/pages/AdminNotFound.jsx')) },
      ],
    },
  ],
  { basename: ROUTER_BASENAME },
);
