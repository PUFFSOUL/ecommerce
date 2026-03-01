import { useState, useEffect } from 'react';
import { TrendingUp, DollarSign, Package } from 'lucide-react';
import { adminApiCall } from '../../../lib/supabase';
import { toast } from 'sonner';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

export default function AdminAnalytics() {
  const [orders, setOrders] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const adminToken = localStorage.getItem('adminAccessToken');
    if (adminToken) {
      localStorage.setItem('accessToken', adminToken);
    }
    loadData();
  }, []);

  async function loadData() {
    try {
      const [ordersData, productsData] = await Promise.all([
        adminApiCall('/orders'),
        adminApiCall('/products'),
      ]);
      setOrders(ordersData);
      setProducts(productsData);
    } catch (error) {
      toast.error('Failed to load analytics');
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  // Process data for charts
  const dailySalesData = () => {
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    
    const dailyData = Array.from({ length: daysInMonth }, (_, i) => ({
      day: i + 1,
      sales: 0,
      revenue: 0,
    }));

    orders.forEach((order: any) => {
      const orderDate = new Date(order.createdAt);
      if (orderDate.getMonth() === currentMonth && orderDate.getFullYear() === currentYear) {
        const day = orderDate.getDate() - 1;
        dailyData[day].sales += 1;
        dailyData[day].revenue += order.total;
      }
    });

    return dailyData.slice(0, 30); // Show last 30 days
  };

  const monthlyRevenueData = () => {
    const monthlyData = Array.from({ length: 12 }, (_, i) => ({
      month: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i],
      revenue: 0,
    }));

    orders.forEach((order: any) => {
      const month = new Date(order.createdAt).getMonth();
      monthlyData[month].revenue += order.total;
    });

    return monthlyData;
  };

  const topSellingProducts = () => {
    const productSales: { [key: string]: { name: string; quantity: number } } = {};

    orders.forEach((order: any) => {
      order.items.forEach((item: any) => {
        if (!productSales[item.productId]) {
          productSales[item.productId] = { name: item.name, quantity: 0 };
        }
        productSales[item.productId].quantity += item.quantity;
      });
    });

    return Object.values(productSales)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);
  };

  if (loading) {
    return <div className="p-8"><div className="text-[#E3C77A]">Loading analytics...</div></div>;
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#F4F4F4] mb-2">Analytics</h1>
        <p className="text-[#7C9A87]">Detailed insights and performance metrics</p>
      </div>

      {/* Daily Sales Chart */}
      <div className="bg-[#0F2E23] rounded-lg p-6 border border-[#7C9A87]/30 mb-6">
        <h2 className="text-xl font-semibold text-[#F4F4F4] mb-4">Daily Sales (Current Month)</h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={dailySalesData()}>
            <CartesianGrid strokeDasharray="3 3" stroke="#7C9A87" opacity={0.3} />
            <XAxis dataKey="day" stroke="#7C9A87" />
            <YAxis stroke="#7C9A87" />
            <Tooltip 
              contentStyle={{ backgroundColor: '#0F2E23', border: '1px solid #7C9A87', borderRadius: '8px' }}
              labelStyle={{ color: '#F4F4F4' }}
            />
            <Legend />
            <Line type="monotone" dataKey="sales" stroke="#E3C77A" strokeWidth={2} name="Sales" />
            <Line type="monotone" dataKey="revenue" stroke="#7C9A87" strokeWidth={2} name="Revenue (KSH)" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Monthly Revenue Chart */}
      <div className="bg-[#0F2E23] rounded-lg p-6 border border-[#7C9A87]/30 mb-6">
        <h2 className="text-xl font-semibold text-[#F4F4F4] mb-4">Monthly Revenue (12 Months)</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={monthlyRevenueData()}>
            <CartesianGrid strokeDasharray="3 3" stroke="#7C9A87" opacity={0.3} />
            <XAxis dataKey="month" stroke="#7C9A87" />
            <YAxis stroke="#7C9A87" />
            <Tooltip 
              contentStyle={{ backgroundColor: '#0F2E23', border: '1px solid #7C9A87', borderRadius: '8px' }}
              labelStyle={{ color: '#F4F4F4' }}
            />
            <Bar dataKey="revenue" fill="#E3C77A" name="Revenue (KSH)" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Top Selling Products */}
      <div className="bg-[#0F2E23] rounded-lg p-6 border border-[#7C9A87]/30">
        <h2 className="text-xl font-semibold text-[#F4F4F4] mb-4">Top Selling Products</h2>
        <div className="space-y-3">
          {topSellingProducts().map((product, index) => (
            <div key={index} className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <span className="text-[#E3C77A] font-bold text-lg">#{index + 1}</span>
                <span className="text-[#F4F4F4]">{product.name}</span>
              </div>
              <span className="text-[#7C9A87] font-semibold">{product.quantity} sold</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}