import { useState, useEffect } from 'react';
import { TrendingUp, DollarSign, Package, AlertTriangle } from 'lucide-react';
import { adminApiCall } from '../../../lib/supabase';
import { toast } from 'sonner';

export default function AdminDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  async function loadStats() {
    try {
      const data = await adminApiCall('/analytics/dashboard');
      setStats(data);
    } catch (error) {
      toast.error('Failed to load dashboard data');
      console.error('Load stats error:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="text-[#E3C77A] text-xl">Loading dashboard...</div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Revenue',
      value: `KSH ${stats?.totalRevenue?.toLocaleString() || 0}`,
      icon: DollarSign,
      color: 'text-green-500',
      bgColor: 'bg-green-500/10',
    },
    {
      title: 'Monthly Revenue',
      value: `KSH ${stats?.monthlyRevenue?.toLocaleString() || 0}`,
      icon: TrendingUp,
      color: 'text-[#E3C77A]',
      bgColor: 'bg-[#E3C77A]/10',
    },
    {
      title: 'Total Sales',
      value: stats?.totalSales || 0,
      icon: Package,
      color: 'text-blue-500',
      bgColor: 'bg-blue-500/10',
    },
    {
      title: 'Low Stock Items',
      value: stats?.lowStockCount || 0,
      icon: AlertTriangle,
      color: 'text-red-500',
      bgColor: 'bg-red-500/10',
    },
  ];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#F4F4F4] mb-2">Dashboard Overview</h1>
        <p className="text-[#7C9A87]">Welcome to your admin dashboard</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((stat) => (
          <div key={stat.title} className="bg-[#0F2E23] rounded-lg p-6 border border-[#7C9A87]/30">
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
            </div>
            <p className="text-[#7C9A87] text-sm mb-1">{stat.title}</p>
            <p className="text-[#F4F4F4] text-2xl font-bold">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Summary */}
        <div className="bg-[#0F2E23] rounded-lg p-6 border border-[#7C9A87]/30">
          <h2 className="text-xl font-semibold text-[#F4F4F4] mb-4">This Month</h2>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-[#7C9A87]">Revenue</span>
              <span className="text-[#E3C77A] font-bold">
                KSH {stats?.monthlyRevenue?.toLocaleString() || 0}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[#7C9A87]">Sales</span>
              <span className="text-[#F4F4F4] font-bold">{stats?.monthlySales || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[#7C9A87]">Products</span>
              <span className="text-[#F4F4F4] font-bold">{stats?.totalProducts || 0}</span>
            </div>
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="bg-[#0F2E23] rounded-lg p-6 border border-[#7C9A87]/30">
          <h2 className="text-xl font-semibold text-[#F4F4F4] mb-4">Low Stock Alerts</h2>
          {stats?.lowStockProducts && stats.lowStockProducts.length > 0 ? (
            <div className="space-y-3">
              {stats.lowStockProducts.slice(0, 5).map((item: any) => (
                <div key={item.productId} className="flex justify-between items-center">
                  <span className="text-[#7C9A87]">Product ID: {item.productId.slice(-8)}</span>
                  <span className="text-red-500 font-bold">{item.remaining} left</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[#7C9A87]">All products are well stocked!</p>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-8 bg-[#0F2E23] rounded-lg p-6 border border-[#7C9A87]/30">
        <h2 className="text-xl font-semibold text-[#F4F4F4] mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            onClick={() => window.location.href = '/ps-admin-panel/products'}
            className="bg-[#E3C77A] text-[#0F2E23] py-3 px-6 rounded-lg font-semibold hover:bg-[#c4a95d] transition"
          >
            Add New Product
          </button>
          <button
            onClick={() => window.location.href = '/ps-admin-panel/inventory'}
            className="bg-[#7C9A87] text-[#F4F4F4] py-3 px-6 rounded-lg font-semibold hover:bg-[#5a7a6a] transition"
          >
            Manage Inventory
          </button>
          <button
            onClick={() => window.location.href = '/ps-admin-panel/orders'}
            className="bg-[#7C9A87] text-[#F4F4F4] py-3 px-6 rounded-lg font-semibold hover:bg-[#5a7a6a] transition"
          >
            View Orders
          </button>
        </div>
      </div>
    </div>
  );
}