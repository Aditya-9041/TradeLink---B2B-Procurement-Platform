import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import Toast from './components/Toast';

// Pages
import Home from './pages/Home';
import Marketplace from './pages/Marketplace';
import MaterialDetail from './pages/MaterialDetail';
import BuyerDashboard from './pages/BuyerDashboard';
import CreateRfq from './pages/CreateRfq';
import RfqDetails from './pages/RfqDetails';
import SellerDashboard from './pages/SellerDashboard';
import SellerListings from './pages/SellerListings';
import SubmitQuotation from './pages/SubmitQuotation';
import Orders from './pages/Orders';
import Messages from './pages/Messages';
import LoginPage from './pages/LoginPage';

function AdminRedirect() {
  React.useEffect(() => {
    window.location.replace('/admin.html');
  }, []);
  return (
    <div className="container" style={{ textAlign: 'center', padding: '80px 20px' }}>
      <p style={{ fontSize: '15px', color: 'var(--text-muted)' }}>Redirecting to TradeLink Admin Portal...</p>
    </div>
  );
}

function MainRouter() {
  const { activeTab, currentUser } = useApp();

  if (!currentUser) {
    return (
      <div className="app-container">
        <main className="main-content" style={{ paddingTop: '24px', paddingBottom: '48px' }}>
          <LoginPage />
        </main>
        <Toast />
      </div>
    );
  }

  const renderCurrentPage = () => {
    switch (activeTab) {
      case 'home':
        return <Home />;
      case 'marketplace':
        return <Marketplace />;
      case 'material-detail':
        return <MaterialDetail />;
      case 'buyer':
        return <BuyerDashboard />;
      case 'create-rfq':
        return <CreateRfq />;
      case 'rfq-details':
        return <RfqDetails />;
      case 'seller':
        return <SellerDashboard />;
      case 'seller-listings':
        return <SellerListings />;
      case 'submit-quotation':
        return <SubmitQuotation />;
      case 'orders':
        return <Orders />;
      case 'messages':
        return <Messages />;
      case 'admin':
        return <AdminRedirect />;
      case 'login':
        return <LoginPage />;
      default:
        return <Home />;
    }

  };

  return (
    <div className="app-container">
      <Navbar />
      <main className="main-content">
        {renderCurrentPage()}
      </main>
      <Footer />
      <CartDrawer />
      <Toast />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainRouter />
    </AppProvider>
  );
}
