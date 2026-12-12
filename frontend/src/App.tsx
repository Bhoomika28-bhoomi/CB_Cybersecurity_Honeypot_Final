import { Navigate, Route, Routes } from 'react-router-dom';
import { useApp } from './context/AppContext';
import AppLayout from './layouts/AppLayout';
import AdminLayout from './layouts/AdminLayout';
import Auth from './pages/Auth';
import SetPassword from './pages/SetPassword';
import HoneypotLogin from './pages/HoneypotLogin';
import Dashboard from './pages/Dashboard';
import Chat from './pages/Chat';
import Accounts from './pages/Accounts';
import Transfer from './pages/Transfer';
import Bills from './pages/Bills';
import Cards from './pages/Cards';
import Loans from './pages/Loans';
import Analytics from './pages/Analytics';
import Support from './pages/Support';
import Profile from './pages/Profile';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminCustomers from './pages/admin/AdminCustomers';
import AdminCustomerDetail from './pages/admin/AdminCustomerDetail';
import AdminTransactions from './pages/admin/AdminTransactions';
import AdminAnalytics from './pages/admin/AdminAnalytics';
import AdminActivity from './pages/admin/AdminActivity';
import AdminSecurity from './pages/admin/AdminSecurity';
import AdminAttackLab from './pages/admin/AdminAttackLab';

export default function App() {
  const { user, loading } = useApp();
  if (loading) return <div className="grid min-h-screen place-items-center text-muted">Loading Citris Banking…</div>;
  const home = user?.role === 'admin' ? '/admin' : '/';
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={home} /> : <Auth role="customer" />} />
      <Route path="/admin/login" element={user ? <Navigate to={home} /> : <Auth role="admin" />} />
      <Route path="/set-password" element={<SetPassword />} />
      <Route path="/honeypot/login" element={<HoneypotLogin />} />

      <Route element={user?.role === 'customer' ? <AppLayout /> : <Navigate to={user ? '/admin' : '/login'} />}>
        <Route index element={<Dashboard />} />
        <Route path="chat" element={<Chat />} />
        <Route path="accounts" element={<Accounts />} />
        <Route path="transfer" element={<Transfer />} />
        <Route path="bills" element={<Bills />} />
        <Route path="cards" element={<Cards />} />
        <Route path="loans" element={<Loans />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="support" element={<Support />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      <Route path="/admin" element={user?.role === 'admin' ? <AdminLayout /> : <Navigate to={user ? '/' : '/admin/login'} />}>
        <Route index element={<AdminDashboard />} />
        <Route path="customers" element={<AdminCustomers />} />
        <Route path="customers/:id" element={<AdminCustomerDetail />} />
        <Route path="transactions" element={<AdminTransactions />} />
        <Route path="analytics" element={<AdminAnalytics />} />
        <Route path="activity" element={<AdminActivity />} />
        <Route path="security" element={<AdminSecurity />} />
        <Route path="attack-lab" element={<AdminAttackLab />} />
      </Route>

      <Route path="*" element={<Navigate to={home} />} />
    </Routes>
  );
}
