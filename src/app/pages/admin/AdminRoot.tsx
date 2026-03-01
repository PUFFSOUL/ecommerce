import { useEffect, useState } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router';
import {
  LayoutDashboard,
  BarChart3,
  Package,
  Warehouse,
  ShoppingBag,
  Settings,
  LogOut,
  Menu,
  X,
  Image,
  ExternalLink,
  FileText,
  Grid3x3,
} from 'lucide-react';

export default function AdminRoot() {
  const [adminUser, setAdminUser] = useState<any>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    console.log('AdminRoot: Checking authentication...');
    const token = localStorage.getItem('adminAccessToken');
    const user = localStorage.getItem('adminUser');
    
    console.log('AdminRoot: Token exists?', !!token);
    console.log('AdminRoot: User data exists?', !!user);
    
    if (!token || !user) {
      console.log('AdminRoot: No auth found, redirecting to login');
      navigate('/ps-secure-admin-2026');
      return;
    }
    
    try {
      const parsedUser = JSON.parse(user);
      console.log('AdminRoot: Setting admin user:', parsedUser);
      setAdminUser(parsedUser);
    } catch (error) {
      console.error('AdminRoot: Failed to parse user data:', error);
      navigate('/ps-secure-admin-2026');
    }
  }, [navigate]);

  function handleLogout() {
    localStorage.removeItem('adminAccessToken');
    localStorage.removeItem('adminUser');
    navigate('/ps-secure-admin-2026');
  }

  const menuItems = [
    { path: '/ps-admin-panel', icon: LayoutDashboard, label: 'Dashboard', exact: true },
    { path: '/ps-admin-panel/analytics', icon: BarChart3, label: 'Analytics' },
    { path: '/ps-admin-panel/products', icon: Package, label: 'Products' },
    { path: '/ps-admin-panel/inventory', icon: Warehouse, label: 'Inventory' },
    { path: '/ps-admin-panel/orders', icon: ShoppingBag, label: 'Orders' },
    { path: '/ps-admin-panel/categories', icon: Grid3x3, label: 'Categories' },
    { path: '/ps-admin-panel/blogs', icon: FileText, label: 'Blogs' },
    { path: '/ps-admin-panel/media', icon: Image, label: 'Media Library' },
    { path: '/ps-admin-panel/settings', icon: Settings, label: 'Settings' },
  ];

  if (!adminUser) {
    return (
      <div className="min-h-screen bg-[#121212] flex items-center justify-center">
        <div className="text-[#E3C77A] text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#121212] flex">
      {/* Sidebar */}
      <aside
        className={`bg-[#0F2E23] border-r border-[#7C9A87]/30 transition-all duration-300 ${
          sidebarOpen ? 'w-64' : 'w-20'
        } flex flex-col`}
      >
        {/* Logo */}
        <div className="p-6 border-b border-[#7C9A87]/30">
          <div className="flex items-center justify-between">
            {sidebarOpen && (
              <h1 className="text-[#E3C77A] text-2xl font-bold">Puff Soul</h1>
            )}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="text-[#F4F4F4] hover:text-[#E3C77A] transition"
            >
              {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
          {sidebarOpen && (
            <p className="text-[#7C9A87] text-sm mt-2">Admin Portal</p>
          )}
        </div>

        {/* Back to Site Button */}
        <div className="p-4 border-b border-[#7C9A87]/30">
          <Link
            to="/"
            className="flex items-center space-x-3 px-4 py-3 w-full rounded-lg bg-[#C8A97E] hover:bg-[#a88b68] text-white transition-colors"
          >
            <ExternalLink className="w-5 h-5 flex-shrink-0" />
            {sidebarOpen && <span>Back to Site</span>}
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4">
          <ul className="space-y-2">
            {menuItems.map((item) => {
              const isActive = item.exact
                ? location.pathname === item.path
                : location.pathname.startsWith(item.path) && item.path !== '/ps-admin-panel';
              
              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition ${
                      isActive
                        ? 'bg-[#E3C77A] text-[#0F2E23] font-semibold'
                        : 'text-[#F4F4F4] hover:bg-[#7C9A87]/20'
                    }`}
                  >
                    <item.icon className="w-5 h-5 flex-shrink-0" />
                    {sidebarOpen && <span>{item.label}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* User Info & Logout */}
        <div className="p-4 border-t border-[#7C9A87]/30">
          {sidebarOpen && (
            <div className="mb-3">
              <p className="text-[#F4F4F4] font-semibold">{adminUser.name}</p>
              <p className="text-[#7C9A87] text-sm">{adminUser.email}</p>
            </div>
          )}
          <button
            onClick={handleLogout}
            className="flex items-center space-x-3 px-4 py-3 w-full rounded-lg text-[#F4F4F4] hover:bg-red-500/20 hover:text-red-500 transition"
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}