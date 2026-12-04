import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, getAuthToken, setAuthToken } from '../services/api';

const AppContext = createContext();

const DEFAULT_SETTINGS = {
  platformName: 'TradeLink B2B Procurement',
  platformFeePercent: 1.5,
  gstRatePercent: 18,
  escrowEnabled: true,
  autoApproveVerifiedSellers: false,
  requireKycForRfqs: true,
  maintenanceMode: false,
  defaultCurrency: 'INR',
  supportEmail: 'support@tradelink.com',
};

export function AppProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const token = getAuthToken();
      const saved = localStorage.getItem('tradelink-user');
      return token && saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [role, setRoleState] = useState(() => {
    try {
      const token = getAuthToken();
      if (!token) return 'visitor';
      const saved = localStorage.getItem('tradelink-user');
      const parsed = saved ? JSON.parse(saved) : null;
      return parsed?.role || localStorage.getItem('tradelink-role') || 'visitor';
    } catch {
      return 'visitor';
    }
  });

  const [activeTab, setActiveTab] = useState(() => {
    try {
      const token = getAuthToken();
      const saved = localStorage.getItem('tradelink-user');
      return token && saved ? 'home' : 'login';
    } catch {
      return 'login';
    }
  });
  const [selectedMaterialId, setSelectedMaterialId] = useState('MAT-101');
  const [selectedRfqId, setSelectedRfqId] = useState('RFQ-1048');

  // Shared cross-page navigation context
  const [marketplaceFilter, setMarketplaceFilter] = useState({ keyword: '', category: 'All categories' });
  const [rfqDraft, setRfqDraft] = useState(null);
  const [draftThread, setDraftThread] = useState(null);
  const [platformSettings, setPlatformSettings] = useState(DEFAULT_SETTINGS);

  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('tradelink-cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ id: Date.now(), message, type });
    setTimeout(() => {
      setToast((prev) => (prev && prev.message === message ? null : prev));
    }, 3400);
  }, []);

  // Hydrate real JWT session + live platform settings from PostgreSQL on boot
  useEffect(() => {
    let cancelled = false;
    async function bootstrapSession() {
      try {
        const pub = await api.getPublicSettings();
        if (!cancelled && pub) setPlatformSettings(pub);
      } catch {
        // Fallback to defaults if server unavailable
      }

      const token = getAuthToken();
      if (token) {
        try {
          const res = await api.getMe();
          if (!cancelled && res?.user) {
            setCurrentUser(res.user);
            setRoleState(res.user.role);
            setActiveTab((prev) => (prev === 'login' ? 'home' : prev));
            return;
          }
        } catch {
          setAuthToken(null);
        }
      }

      if (!cancelled) {
        setCurrentUser(null);
        setRoleState('visitor');
        setActiveTab('login');
      }
    }

    bootstrapSession();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('tradelink-role', role);
  }, [role]);

  useEffect(() => {
    localStorage.setItem('tradelink-cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('tradelink-user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('tradelink-user');
    }
  }, [currentUser]);

  const setRole = async (newRole) => {
    if (newRole === 'visitor') {
      await api.logout();
      setCurrentUser(null);
      setRoleState('visitor');
      showToast('Switched to unauthenticated Visitor mode', 'info');
      return;
    }

    try {
      const res = await api.demoLogin(newRole);
      setCurrentUser(res.user);
      setRoleState(res.user.role);
      if (res.user.role === 'admin' && res.token) {
        localStorage.setItem('tradelink-admin-session', JSON.stringify(res.user));
        localStorage.setItem('tradelink-admin-token', res.token);
      }
      setRefreshTrigger((prev) => prev + 1);
      showToast(`Authenticated as ${res.user.name} (${res.user.role.toUpperCase()})`, 'success');
    } catch (err) {
      showToast(err.message || `Could not switch persona to ${newRole}`, 'danger');
    }
  };

  const loginUser = (user, token = null) => {
    if (token) setAuthToken(token);
    setCurrentUser(user);
    setRoleState(user.role);
    if (user.role === 'admin') {
      try {
        localStorage.setItem('tradelink-admin-session', JSON.stringify(user));
        if (token) localStorage.setItem('tradelink-admin-token', token);
      } catch {}
    }
    setRefreshTrigger((prev) => prev + 1);
    showToast(`Welcome back, ${user.name}! (${user.role.toUpperCase()})`, 'success');
  };

  const logoutUser = async () => {
    await api.logout();
    setCurrentUser(null);
    setRoleState('visitor');
    setActiveTab('login');
    try {
      localStorage.removeItem('tradelink-admin-session');
      localStorage.removeItem('tradelink-admin-token');
    } catch {}
    setRefreshTrigger((prev) => prev + 1);
    showToast('Signed out securely', 'info');
  };

  const navigate = (tab, params = {}) => {
    if (tab === 'admin') {
      window.location.href = '/admin.html';
      return;
    }
    if (params.materialId) setSelectedMaterialId(params.materialId);
    if (params.rfqId) setSelectedRfqId(params.rfqId);
    if (params.marketplaceFilter) setMarketplaceFilter(params.marketplaceFilter);
    if (params.rfqDraft !== undefined) setRfqDraft(params.rfqDraft);
    if (params.draftThread) setDraftThread(params.draftThread);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openMessageThread = ({ threadId, threadTitle, recipient, rfqRef = null, materialRef = null }) => {
    setDraftThread({ threadId, threadTitle, recipient, rfqRef, materialRef });
    setActiveTab('messages');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addToCart = (material, quantity) => {
    const targetQty = Math.max(Number(quantity || material.moq || 1), material.moq || 1);
    if (material.stock <= 0) {
      showToast(`${material.title} is currently out of stock`, 'danger');
      return;
    }
    if (targetQty > material.stock) {
      showToast(`Only ${material.stock.toLocaleString()} ${material.unit} available in inventory`, 'danger');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((item) => item.material.id === material.id);
      if (existing) {
        const nextQty = Math.min(material.stock, existing.quantity + targetQty);
        return prev.map((item) =>
          item.material.id === material.id ? { ...item, quantity: nextQty } : item
        );
      }
      return [...prev, { material, quantity: targetQty }];
    });
    showToast(`Added ${material.title} (${targetQty.toLocaleString()} ${material.unit}) to Procurement Cart!`, 'success');
  };

  const updateCartQuantity = (materialId, quantity) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.material.id !== materialId) return item;
        const minQty = item.material.moq || 1;
        const maxQty = item.material.stock || 999999;
        const clamped = Math.max(minQty, Math.min(maxQty, Number(quantity) || minQty));
        return { ...item, quantity: clamped };
      })
    );
  };

  const removeFromCart = (materialId) => {
    setCart((prev) => prev.filter((item) => item.material.id !== materialId));
    showToast('Item removed from cart', 'info');
  };

  const clearCart = () => setCart([]);

  const triggerRefresh = () => setRefreshTrigger((prev) => prev + 1);

  return (
    <AppContext.Provider
      value={{
        currentUser,
        loginUser,
        logoutUser,
        role,
        setRole,
        activeTab,
        setActiveTab,
        selectedMaterialId,
        setSelectedMaterialId,
        selectedRfqId,
        setSelectedRfqId,
        marketplaceFilter,
        setMarketplaceFilter,
        rfqDraft,
        setRfqDraft,
        draftThread,
        setDraftThread,
        openMessageThread,
        platformSettings,
        cart,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        isCartOpen,
        setIsCartOpen,
        toast,
        showToast,
        navigate,
        refreshTrigger,
        triggerRefresh,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
