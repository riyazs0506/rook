import { lazy } from 'react'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { TooltipProvider } from '@/components/ui/tooltip'
import StoreLayout from '@/layouts/StoreLayout'
import Home from '@/pages/home/Home'
import NotFound from '@/pages/info/NotFound'

// Route-level code splitting: each page loads on demand.
const Shop = lazy(() => import('@/pages/shop/Shop'))
const collections = () => import('@/pages/collections/Collections')
const CollectionsIndex = lazy(() => collections().then((m) => ({ default: m.CollectionsIndex })))
const CollectionPage = lazy(() => collections().then((m) => ({ default: m.CollectionPage })))
const ProductPage = lazy(() => import('@/pages/products/ProductPage'))
const RookBoxPage = lazy(() => import('@/pages/rook-box/RookBoxPage'))
const Designer = lazy(() => import('@/pages/designer/Designer'))
const Cart = lazy(() => import('@/pages/cart/Cart'))
const checkout = () => import('@/pages/checkout/Checkout')
const Checkout = lazy(checkout)
const OrderConfirmation = lazy(() => checkout().then((m) => ({ default: m.OrderConfirmation })))
const Wishlist = lazy(() => import('@/pages/wishlist/Wishlist'))
const closet = () => import('@/pages/closet/Closet')
const ClosetLayout = lazy(() => closet().then((m) => ({ default: m.ClosetLayout })))
const ClosetOverview = lazy(() => closet().then((m) => ({ default: m.ClosetOverview })))
const MyShirts = lazy(() => closet().then((m) => ({ default: m.MyShirts })))
const ClosetCollections = lazy(() => closet().then((m) => ({ default: m.Collections })))
const Planner = lazy(() => closet().then((m) => ({ default: m.Planner })))
const SavedBoxes = lazy(() => closet().then((m) => ({ default: m.SavedBoxes })))
const auth = () => import('@/pages/account/Auth')
const Login = lazy(() => auth().then((m) => ({ default: m.Login })))
const Register = lazy(() => auth().then((m) => ({ default: m.Register })))
const ForgotPassword = lazy(() => auth().then((m) => ({ default: m.ForgotPassword })))
const acct = () => import('@/pages/account/AccountPages')
const AccountLayout = lazy(() => acct().then((m) => ({ default: m.AccountLayout })))
const AccountOverview = lazy(() => acct().then((m) => ({ default: m.AccountOverview })))
const Profile = lazy(() => acct().then((m) => ({ default: m.Profile })))
const Addresses = lazy(() => acct().then((m) => ({ default: m.Addresses })))
const Orders = lazy(() => acct().then((m) => ({ default: m.Orders })))
const OrderDetail = lazy(() => acct().then((m) => ({ default: m.OrderDetail })))
const Preferences = lazy(() => acct().then((m) => ({ default: m.Preferences })))
const EmailPreviews = lazy(() => acct().then((m) => ({ default: m.EmailPreviews })))
const NotificationCentre = lazy(() => import('@/pages/notifications/NotificationCentre'))
const info = () => import('@/pages/info/InfoPages')
const OurStory = lazy(() => info().then((m) => ({ default: m.OurStory })))
const Faq = lazy(() => info().then((m) => ({ default: m.Faq })))
const Contact = lazy(() => info().then((m) => ({ default: m.Contact })))
const ShippingPolicy = lazy(() => info().then((m) => ({ default: m.ShippingPolicy })))
const ReturnPolicy = lazy(() => info().then((m) => ({ default: m.ReturnPolicy })))
const PrivacyPolicy = lazy(() => info().then((m) => ({ default: m.PrivacyPolicy })))
const Terms = lazy(() => info().then((m) => ({ default: m.Terms })))

// ROOK Studio — separate layout, loaded only when visited.
const StudioLayout = lazy(() => import('@/layouts/StudioLayout'))
const Dashboard = lazy(() => import('@/pages/rook-studio/Dashboard'))
const cat = () => import('@/pages/rook-studio/CatalogAdmin')
const ProductsAdmin = lazy(() => cat().then((m) => ({ default: m.ProductsAdmin })))
const ProductEditor = lazy(() => cat().then((m) => ({ default: m.ProductEditor })))
const InventoryAdmin = lazy(() => cat().then((m) => ({ default: m.InventoryAdmin })))
const RookBoxAdmin = lazy(() => cat().then((m) => ({ default: m.RookBoxAdmin })))
const ord = () => import('@/pages/rook-studio/OrdersAdmin')
const OrdersAdmin = lazy(() => ord().then((m) => ({ default: m.OrdersAdmin })))
const OrderAdminDetail = lazy(() => ord().then((m) => ({ default: m.OrderAdminDetail })))
const CustomersAdmin = lazy(() => ord().then((m) => ({ default: m.CustomersAdmin })))
const CustomerDetail = lazy(() => ord().then((m) => ({ default: m.CustomerDetail })))
const cnt = () => import('@/pages/rook-studio/ContentAdmin')
const ContentAdmin = lazy(() => cnt().then((m) => ({ default: m.ContentAdmin })))
const MediaAdmin = lazy(() => cnt().then((m) => ({ default: m.MediaAdmin })))
const mkt = () => import('@/pages/rook-studio/MarketingAdmin')
const MarketingAdmin = lazy(() => mkt().then((m) => ({ default: m.MarketingAdmin })))
const NotificationsAdmin = lazy(() => mkt().then((m) => ({ default: m.NotificationsAdmin })))
const EmailsAdmin = lazy(() => mkt().then((m) => ({ default: m.EmailsAdmin })))
const rep = () => import('@/pages/rook-studio/ReportsAdmin')
const ReportsAdmin = lazy(() => rep().then((m) => ({ default: m.ReportsAdmin })))
const AuditAdmin = lazy(() => rep().then((m) => ({ default: m.AuditAdmin })))
const SettingsAdmin = lazy(() => rep().then((m) => ({ default: m.SettingsAdmin })))

const router = createBrowserRouter([
  {
    element: <StoreLayout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/shop', element: <Shop /> },
      { path: '/shop/:segment', element: <Shop /> },
      { path: '/collections', element: <CollectionsIndex /> },
      { path: '/collections/:slug', element: <CollectionPage /> },
      { path: '/product/:slug', element: <ProductPage /> },
      { path: '/rook-box', element: <RookBoxPage /> },
      { path: '/designer', element: <Designer /> },
      { path: '/build-your-box', element: <Navigate to="/rook-box" replace /> },
      { path: '/cart', element: <Cart /> },
      { path: '/checkout', element: <Checkout /> },
      { path: '/checkout/confirmation/:orderId', element: <OrderConfirmation /> },
      { path: '/wishlist', element: <Wishlist /> },
      {
        path: '/my-closet',
        element: <ClosetLayout />,
        children: [
          { index: true, element: <ClosetOverview /> },
          { path: 'shirts', element: <MyShirts /> },
          { path: 'collections', element: <ClosetCollections /> },
          { path: 'planner', element: <Planner /> },
          { path: 'boxes', element: <SavedBoxes /> },
        ],
      },
      { path: '/account/login', element: <Login /> },
      { path: '/account/register', element: <Register /> },
      { path: '/account/forgot-password', element: <ForgotPassword /> },
      {
        path: '/account',
        element: <AccountLayout />,
        children: [
          { index: true, element: <AccountOverview /> },
          { path: 'profile', element: <Profile /> },
          { path: 'addresses', element: <Addresses /> },
          { path: 'orders', element: <Orders /> },
          { path: 'orders/:orderId', element: <OrderDetail /> },
          { path: 'notifications', element: <NotificationCentre /> },
          { path: 'settings', element: <Preferences /> },
          { path: 'email-previews', element: <EmailPreviews /> },
        ],
      },
      { path: '/our-story', element: <OurStory /> },
      { path: '/about', element: <Navigate to="/our-story" replace /> },
      { path: '/faq', element: <Faq /> },
      { path: '/contact', element: <Contact /> },
      { path: '/shipping-policy', element: <ShippingPolicy /> },
      { path: '/return-policy', element: <ReturnPolicy /> },
      { path: '/privacy-policy', element: <PrivacyPolicy /> },
      { path: '/terms', element: <Terms /> },
      { path: '*', element: <NotFound /> },
    ],
  },
  {
    path: '/rook-studio',
    element: <StudioLayout />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'products', element: <ProductsAdmin /> },
      { path: 'products/new', element: <ProductEditor /> },
      { path: 'products/:id', element: <ProductEditor /> },
      { path: 'inventory', element: <InventoryAdmin /> },
      { path: 'rook-box', element: <RookBoxAdmin /> },
      { path: 'orders', element: <OrdersAdmin /> },
      { path: 'orders/:orderId', element: <OrderAdminDetail /> },
      { path: 'customers', element: <CustomersAdmin /> },
      { path: 'customers/:customerId', element: <CustomerDetail /> },
      { path: 'content', element: <ContentAdmin /> },
      { path: 'media', element: <MediaAdmin /> },
      { path: 'marketing', element: <MarketingAdmin /> },
      { path: 'notifications', element: <NotificationsAdmin /> },
      { path: 'emails', element: <EmailsAdmin /> },
      { path: 'reports', element: <ReportsAdmin /> },
      { path: 'audit', element: <AuditAdmin /> },
      { path: 'settings', element: <SettingsAdmin /> },
    ],
  },
])

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider>
        <RouterProvider router={router} />
      </TooltipProvider>
    </MotionConfig>
  )
}
