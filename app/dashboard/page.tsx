'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Truck, MapPin, Package, CheckCircle, Clock, 
  Menu, X, LogOut, Phone, User, RefreshCw, LayoutDashboard, XCircle
} from 'lucide-react';
import { LogoutLink } from '@kinde-oss/kinde-auth-nextjs';
import Image from 'next/image';

interface Order {
  id: string;
  order_number: string;
  status: string;
  customer_name: string;
  customer_phone: string;
  shipping_address: any;
  total_amount: number;
  created_at: string;
  delivery_notes?: string;
  delivered_at?: string;
  order_items: any[];
}

interface Stats {
  accepted: number;
  delivered: number;
  ignored: number;
  total: number;
}

type TabType = 'dashboard' | 'orders' | 'accepted' | 'delivered' | 'ignored' | 'profile';

export default function DashboardPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<Stats>({ accepted: 0, delivered: 0, ignored: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [user, setUser] = useState<any>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    checkAuthAndFetch();
  }, [activeTab]);

  async function checkAuthAndFetch() {
    setLoading(true);
    try {
      const syncRes = await fetch('/api/sync-user');
      const syncData = await syncRes.json();
      
      if (syncData.error) {
        if (syncRes.status === 401) router.push('/api/auth/login');
        else if (syncRes.status === 403) router.push('/login?error=unauthorized');
        return;
      }
      
      setUser(syncData.user);

      // Determine content to fetch based on tab
      let statusParam = '';
      if (activeTab === 'orders') statusParam = 'new';
      else if (activeTab === 'accepted') statusParam = 'active'; // This API returns 'active' (ACCEPTED/OUT_FOR_DELIVERY)
      else if (activeTab === 'delivered') statusParam = 'history'; // This returns delivered/cancelled
      else if (activeTab === 'ignored') statusParam = 'history'; // We might need to filter history for REJECTED
      else if (activeTab === 'dashboard') statusParam = 'all'; // We need an 'all' or 'stats' endpoint really.

      // Fallback: If 'dashboard' or 'profile', we might fetching a summary or nothing specific yet.
      // For now, let's fetch 'new' orders for dashboard as "Available Orders"
      
      if (activeTab === 'dashboard') statusParam = 'new';
      
      const ordersRes = await fetch(`/api/delivery/orders?status=${statusParam !== 'all' ? statusParam : ''}`); 
      
      const ordersData = await ordersRes.json();

      if (ordersData.orders) {
        let displayedOrders = ordersData.orders;
        
        // Client-side filtering for specific tabs if API is broad
        if (activeTab === 'delivered') {
           displayedOrders = displayedOrders.filter((o: Order) => o.status === 'DELIVERED');
        }
        if (activeTab === 'ignored') {
           displayedOrders = displayedOrders.filter((o: Order) => o.status === 'REJECTED_BY_DELIVERY');
        }

        setOrders(displayedOrders);
        
      // Fetch stats for all tabs
      // Do this in parallel if possible, or independent of orders
      // But for simplicity, let's fetch stats here
      try {
          const statsRes = await fetch('/api/delivery/stats');
          const statsData = await statsRes.json();
          if (statsData.stats) {
              setStats(statsData.stats);
          }
      } catch (e) {
          console.error('Failed to fetch stats', e);
      }
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  }

  async function updateStatus(orderId: string, newStatus: string) {
    if (!confirm('Are you sure you want to update this order status?')) return;
    
    try {
      const res = await fetch('/api/delivery/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, status: newStatus })
      });

      if (!res.ok) {
        const error = await res.json();
        alert(`Failed: ${error.error}`);
        return;
      }
      checkAuthAndFetch();
    } catch (error) {
      alert('Failed to update status');
    }
  }

  const tabs: { id: TabType; label: string; icon: any }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'orders', label: 'Orders', icon: Package },
    { id: 'accepted', label: 'Accepted', icon: CheckCircle },
    { id: 'delivered', label: 'Delivered', icon: Truck },
    { id: 'ignored', label: 'Ignored', icon: XCircle },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  // Common background style for components
  const componentBgStyle = {
    backgroundImage: 'linear-gradient(rgba(255, 255, 255, 0.9), rgba(255, 255, 255, 0.9)), url(/landing-bg.jpg)',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row font-sans">
      
      {/* Mobile Header */}
      <div className="md:hidden bg-white border-b border-gray-200 p-4 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <span className="font-bold text-lg text-indigo-600">Delivery Portal</span>
        </div>
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="p-2 hover:bg-gray-100 rounded-lg">
          {isMobileMenuOpen ? <X /> : <Menu />}
        </button>
      </div>

      {/* Sidebar Navigation */}
      <aside className={`
        fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-gray-100 transform transition-transform duration-300 ease-in-out md:translate-x-0 md:static md:h-screen
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="p-6 h-full flex flex-col">
          <div className="mb-8 px-2">
            <h1 className="font-bold text-xl text-indigo-600">Delivery Portal</h1>
          </div>

          <nav className="space-y-1 flex-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id); setIsMobileMenuOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium text-sm
                  ${activeTab === tab.id 
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200' 
                    : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
                  }
                `}
              >
                <tab.icon className={`h-5 w-5 ${activeTab === tab.id ? 'text-white' : 'text-gray-400'}`} />
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="mt-auto border-t border-gray-100 pt-6">
            <LogoutLink className="w-full flex items-center gap-2 px-4 py-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors font-medium text-sm">
              <LogOut className="h-4 w-4" /> Logout
            </LogoutLink>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto h-[calc(100vh-73px)] md:h-screen relative p-4 md:p-8 bg-gray-50">
        <div className="max-w-6xl mx-auto">
          
          {/* Header Section */}
          <header className="mb-8">
            <h2 className="text-3xl font-bold text-gray-900">Welcome, {user?.name?.split(' ')[0] || 'Agent'}</h2>
            <p className="text-gray-500 mt-1">Here's your delivery overview</p>
          </header>

          {/* Dashboard Stats (Only show on Dashboard tab) */}
          {activeTab === 'dashboard' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <StatsCard 
                title="Orders Accepted" 
                value={stats.accepted} 
                total={stats.total} 
                color="blue" 
                icon={CheckCircle}
                bgStyle={componentBgStyle}
              />
              <StatsCard 
                title="Orders Delivered" 
                value={stats.delivered} 
                total={stats.total} 
                color="green" 
                icon={Truck}
                bgStyle={componentBgStyle}
              />
              <StatsCard 
                title="Orders Ignored" 
                value={stats.ignored} 
                total={stats.total} 
                color="orange" 
                icon={XCircle}
                bgStyle={componentBgStyle}
              />
            </div>
          )}

          {/* User Profile View */}
          {activeTab === 'profile' ? (
             <div className="bg-white rounded-3xl p-8 shadow-sm max-w-2xl" style={componentBgStyle}>
                <div className="flex items-center gap-6 mb-6">
                    <div className="w-24 h-24 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-500 text-3xl font-bold border-4 border-white shadow-sm">
                        {user?.name?.[0] || 'U'}
                    </div>
                    <div>
                        <h3 className="text-2xl font-bold text-gray-900">{user?.name}</h3>
                        <p className="text-gray-500">{user?.email}</p>
                        <span className="inline-block mt-2 px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold uppercase">
                            Active Agent
                        </span>
                    </div>
                </div>
                <div className="border-t border-gray-100 pt-6">
                    <h4 className="font-bold text-gray-900 mb-4">Account Details</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 bg-white/50 backdrop-blur-sm rounded-xl border border-white/50">
                            <p className="text-xs text-gray-500 uppercase mb-1">Role</p>
                            <p className="font-semibold">Delivery Partner</p>
                        </div>
                        <div className="p-4 bg-white/50 backdrop-blur-sm rounded-xl border border-white/50">
                            <p className="text-xs text-gray-500 uppercase mb-1">Joined</p>
                            <p className="font-semibold">{new Date().toLocaleDateString()}</p>
                        </div>
                    </div>
                </div>
             </div>
          ) : (
            /* Orders List Section */
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold text-gray-800">
                        {activeTab === 'dashboard' ? 'Available Orders' : 
                         activeTab === 'orders' ? 'New Requests' :
                         activeTab === 'accepted' ? 'Active Deliveries' :
                         activeTab === 'delivered' ? 'Delivered Orders' :
                         'Ignored Orders'}
                    </h3>
                    <button onClick={checkAuthAndFetch} className="text-indigo-600 font-medium text-sm hover:underline flex items-center gap-1">
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
                    </button>
                </div>

                {loading ? (
                    <div className="py-20 text-center text-gray-500">Loading...</div>
                ) : orders.length === 0 ? (
                    <div className="bg-white rounded-xl p-10 text-center shadow-sm" style={componentBgStyle}>
                        <p className="text-gray-500">No orders found in this category.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                        {orders.map((order) => (
                            <OrderCard 
                                key={order.id} 
                                order={order} 
                                onUpdateStatus={updateStatus}
                                showActions={true}
                                bgStyle={componentBgStyle}
                            />
                        ))}
                    </div>
                )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function StatsCard({ title, value, total, color, icon: Icon, bgStyle }: any) {
    const colors: any = {
        blue: { text: 'text-blue-500', bg: 'bg-blue-50', ring: 'border-blue-500' },
        green: { text: 'text-green-500', bg: 'bg-green-50', ring: 'border-green-500' },
        orange: { text: 'text-orange-500', bg: 'bg-orange-50', ring: 'border-orange-500' },
    };
    
    const percentage = total > 0 ? Math.round((value / total) * 100) : 0;
    
    return (
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col items-center justify-center text-center relative overflow-hidden" style={bgStyle}>
             <div className={`mb-4 w-12 h-12 rounded-full ${colors[color].bg} ${colors[color].text} flex items-center justify-center border-2 border-white/50 shadow-sm`}>
                <Icon className="w-6 h-6" />
             </div>
             
             {/* Circular Progress Placeholder */}
             <div className="relative w-24 h-24 flex items-center justify-center mb-2">
                <svg className="w-full h-full transform -rotate-90">
                    <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="6" fill="transparent" className="text-gray-200/50" />
                    <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="6" fill="transparent" 
                        strokeDasharray={251.2} 
                        strokeDashoffset={251.2 - (251.2 * percentage) / 100} 
                        className={colors[color].text} 
                    />
                </svg>
                <span className="absolute text-2xl font-bold text-gray-800">{value}</span>
             </div>
             
             <p className={`text-sm font-bold ${colors[color].text}`}>{percentage}%</p>
             <p className="text-xs text-gray-500 font-medium uppercase mt-1 opacity-90">{title}</p>
        </div>
    );
}

function OrderCard({ order, onUpdateStatus, showActions, bgStyle }: any) {
    return (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow" style={bgStyle}>
            <div className="flex justify-between items-start mb-4">
                <div>
                     <span className="bg-gray-100/80 backdrop-blur-sm text-gray-500 text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider border border-gray-200/50">
                        #{order.order_number}
                    </span>
                    <h4 className="font-bold text-gray-900 mt-1">{order.order_items.length} Items</h4>
                    <p className="text-indigo-600 font-bold">₹{order.total_amount.toFixed(2)}</p>
                </div>
                
                {/* Status Badge */}
                 <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide border border-transparent shadow-sm 
                    ${order.status === 'DELIVERED' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}
                 `}>
                    {order.status === 'ASSIGNED' ? 'PAID' : order.status.replace(/_/g, ' ')}
                </span>
            </div>
            
            <div className="space-y-3 mb-6 bg-white/40 backdrop-blur-sm p-3 rounded-xl border border-white/40">
                <div>
                    <p className="text-xs text-gray-500 uppercase font-bold">Pickup</p>
                    <p className="text-sm font-semibold text-gray-800">AuraSutra Medical Ltd</p>
                </div>
                 <div>
                    <p className="text-xs text-gray-500 uppercase font-bold">Deliver</p>
                    <p className="text-sm text-gray-700 truncate">
                        {order.shipping_address ? JSON.stringify(order.shipping_address).slice(0, 30) + '...' : 'Address'}
                    </p>
                </div>
            </div>
            
            <div className="flex items-center justify-between mt-auto">
                 <p className="text-xs text-gray-500 font-medium bg-white/50 px-2 py-1 rounded-md">
                    {new Date(order.created_at).toLocaleDateString()}
                 </p>
                 
                 {/* Action Buttons based on Status */}
                 {order.status === 'ASSIGNED' && (
                    <button 
                        onClick={() => onUpdateStatus(order.id, 'ACCEPTED_FOR_DELIVERY')}
                        className="text-xs font-bold text-indigo-600 hover:bg-indigo-50 px-3 py-1.5 rounded-lg transition-colors flex items-center bg-white shadow-sm border border-indigo-100"
                    >
                        View Details →
                    </button>
                 )}
                 {order.status === 'ACCEPTED_FOR_DELIVERY' && (
                    <button 
                        onClick={() => onUpdateStatus(order.id, 'OUT_FOR_DELIVERY')}
                        className="text-xs font-bold text-indigo-600 hover:bg-indigo-50 px-3 py-1.5 rounded-lg transition-colors flex items-center bg-white shadow-sm border border-indigo-100"
                    >
                        Start Delivery →
                    </button>
                 )}
            </div>
        </div>
    );
}
