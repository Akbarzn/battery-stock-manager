import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout, { type PageKey } from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import StockTransactions from './pages/StockTransactions';
import ProductionOrders from './pages/ProductionOrders';

function AppContent() {
  const { user } = useAuth();
  const [page, setPage] = useState<PageKey>('dashboard');

  if (!user) {
    return <Login />;
  }

  return (
    <Layout page={page} onNavigate={setPage}>
      {page === 'dashboard' ? <Dashboard /> : null}
      {page === 'products' ? <Products /> : null}
      {page === 'transactions' ? <StockTransactions /> : null}
      {page === 'orders' ? <ProductionOrders /> : null}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
