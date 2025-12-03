import React, { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  FileBarChart,
  Users,
  Menu,
  X,
  LogOut,
  Store,
  Truck,
  Settings
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useShop } from '../contexts/ShopContext.jsx';
import { ShopSettings } from '../components/ShopSettings.jsx';

export const AdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { settings: shopSettings } = useShop();
  const [showShopSettings, setShowShopSettings] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleShopSettings = () => {
    setShowShopSettings(true);
  };

  const navigation = [
    { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
    { name: 'Manajemen Produk', href: '/admin/products', icon: Package },
    { name: 'Manajemen Pelanggan', href: '/admin/customers', icon: Users },
    { name: 'Pesanan Delivery', href: '/admin/delivery-orders', icon: Truck },
    { name: 'Manajemen User', href: '/admin/users', icon: Users },
    { name: 'Laporan', href: '/admin/reports', icon: FileBarChart },
  ];

  return (
    <div className="h-screen flex overflow-hidden bg-gray-100">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 flex z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <div className="fixed inset-0 bg-gray-600 opacity-75"></div>
        </div>
      )}

      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 flex flex-col w-64 bg-white shadow-lg transform ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      } transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0 z-50 lg:z-0`}>
        <div className="flex items-center justify-between h-16 px-4 bg-blue-600 text-white">
          <div className="flex items-center">
            <Store className="h-8 w-8" />
            <span className="ml-2 font-bold text-lg">{shopSettings?.name || 'Raka Shop'}</span>
          </div>
          <button 
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-white hover:text-gray-300"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="flex-1 flex flex-col overflow-y-auto">
          <nav className="flex-1 px-2 py-4 space-y-1">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`group flex items-center px-2 py-2 text-base font-medium rounded-md ${
                    isActive
                      ? 'bg-blue-100 text-blue-900'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <item.icon className={`mr-4 flex-shrink-0 h-6 w-6 ${
                    isActive ? 'text-blue-500' : 'text-gray-400 group-hover:text-gray-500'
                  }`} />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          <div className="flex-shrink-0 flex border-t border-gray-200 p-4">
            <div className="flex items-center justify-between w-full">
              <button
                onClick={handleShopSettings}
                className="flex items-center flex-1 text-left hover:bg-gray-50 p-2 rounded-lg transition-colors group"
                title="Pengaturan Toko"
              >
                <div className="flex-shrink-0">
                  <div className="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold group-hover:bg-blue-700 transition-colors">
                    {user?.name.charAt(0)}
                  </div>
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-700 group-hover:text-gray-900">{user?.name}</p>
                  <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
                </div>
                <div className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity">
                  <Settings className="h-4 w-4 text-gray-400 group-hover:text-gray-600" />
                </div>
              </button>
              <button
                onClick={handleLogout}
                className="text-gray-400 hover:text-gray-600 ml-2"
                title="Logout"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className={`${sidebarOpen ? 'overflow-hidden' : 'overflow-auto'} flex-1`}>
        <div className="lg:hidden sticky top-0 z-10">
          <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200 bg-white">
            <button
              onClick={() => setSidebarOpen(true)}
              className="text-gray-500 hover:text-gray-600"
            >
              <Menu className="h-6 w-6" />
            </button>
            <h1 className="text-lg font-semibold">{shopSettings?.name || 'Raka Shop'} Admin</h1>
            <div></div>
          </div>
        </div>

        <main className="flex-1 overflow-y-auto bg-white pt-0 lg:pt-6">
          <div className="py-6">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <Outlet />
            </div>
          </div>
        </main>
      </div>

      {/* Shop Settings Modal */}
      <ShopSettings
        isOpen={showShopSettings}
        onClose={() => setShowShopSettings(false)}
      />
    </div>
  );
};