import { createBrowserRouter, redirect } from "react-router";
import Root from "./Root";
import Home from "./pages/Home";
import Shop from "./pages/Shop";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Blogs from "./pages/Blogs";
import BlogDetail from "./pages/BlogDetail";
import ProductDetail from "./pages/ProductDetail";
import Checkout from "./pages/Checkout";
import CustomerDashboard from "./pages/CustomerDashboard";
import CustomerLogin from "./pages/CustomerLogin";
import CustomerSignup from "./pages/CustomerSignup";
import DebugShop from "./pages/DebugShop";

// Admin pages
import AdminLogin from "./pages/admin/AdminLogin";
import AdminRoot from "./pages/admin/AdminRoot";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminAnalytics from "./pages/admin/AdminAnalytics";
import AdminProducts from "./pages/admin/AdminProducts";
import AdminInventory from "./pages/admin/AdminInventory";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminMediaLibrary from "./pages/admin/AdminMediaLibrary";
import AdminBlogs from "./pages/admin/AdminBlogs";
import AdminCategories from "./pages/admin/AdminCategories";

// Router configuration for the application
export const router = createBrowserRouter([
  {
    path: "/",
    Component: Root,
    children: [
      { index: true, Component: Home },
      { path: "shop", Component: Shop },
      { path: "debug-shop", Component: DebugShop },
      { path: "about", Component: About },
      { path: "contact", Component: Contact },
      { path: "blogs", Component: Blogs },
      { path: "blogs/:slug", Component: BlogDetail },
      { path: "product/:id", Component: ProductDetail },
      { path: "checkout", Component: Checkout },
      { path: "customer/login", Component: CustomerLogin },
      { path: "customer/signup", Component: CustomerSignup },
      { path: "customer/dashboard", Component: CustomerDashboard },
    ],
  },
  {
    path: "/ps-secure-admin-2026",
    Component: AdminLogin,
  },
  // Redirect old admin routes to new secure routes
  {
    path: "/admin/login",
    loader: () => redirect("/ps-secure-admin-2026")
  },
  {
    path: "/admin/*",
    loader: () => redirect("/ps-admin-panel")
  },
  {
    path: "/admin",
    loader: () => redirect("/ps-admin-panel")
  },
  {
    path: "/ps-admin-panel",
    Component: AdminRoot,
    children: [
      { index: true, Component: AdminDashboard },
      { path: "analytics", Component: AdminAnalytics },
      { path: "products", Component: AdminProducts },
      { path: "inventory", Component: AdminInventory },
      { path: "orders", Component: AdminOrders },
      { path: "categories", Component: AdminCategories },
      { path: "media", Component: AdminMediaLibrary },
      { path: "settings", Component: AdminSettings },
      { path: "blogs", Component: AdminBlogs },
    ],
  },
]);