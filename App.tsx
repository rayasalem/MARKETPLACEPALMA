
import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import { Auth } from './components/Auth';
import PublicWebsite from './components/PublicWebsite';
import PublicCatalog from './components/PublicCatalog';
import { CustomerView } from './views/CustomerView';
import { MerchantView } from './views/MerchantView';
import { BrokerView } from './views/BrokerView';
import { AdminView } from './views/AdminView';
import StudentView from './views/StudentView';
import ProfileView from './views/ProfileView';
import PublicBrokerPage from './views/PublicBrokerPage';
import PublicProductDetails from './views/PublicProductDetails';
import { PendingReview } from './components/PendingReview';
import { User, Product, CartItem } from './types';
import { marketStore } from './store';
import { Language } from './translations';
import { ToastProvider } from './components/ToastProvider';

const loadUser = (): User | null => {
  const stored = localStorage.getItem('palma_current_user');
  return stored ? JSON.parse(stored) : null;
};

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState('home');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [authView, setAuthView] = useState<'LOGIN' | 'ROLE_SELECT' | 'REGISTER_MERCHANT' | 'REGISTER_BROKER' | 'REGISTER_CUSTOMER' | 'REGISTER_STUDENT'>('LOGIN');
  const [lang, setLang] = useState<Language>('ar');
  
  // Public State: 'LANDING' | 'CATALOG' | 'AUTH' | 'BROKER_PAGE' | 'PRODUCT_DETAILS'
  const [publicState, setPublicState] = useState<'LANDING' | 'CATALOG' | 'AUTH' | 'BROKER_PAGE' | 'PRODUCT_DETAILS'>('LANDING');
  const [publicBrokerId, setPublicBrokerId] = useState<string | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  // Sync language with document for components that rely on DOM direction
  useEffect(() => {
    document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    // Check for referral code or broker page
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref');
    const brokerRef = params.get('broker');
    const productRef = params.get('product');

    if (ref) {
      marketStore.setReferral(ref);
      console.log(`[Palma] Referral tracked: ${ref}`);
    }

    if (brokerRef) {
      setPublicBrokerId(brokerRef);
      setPublicState('BROKER_PAGE');
    }

    if (productRef) {
      handleViewProduct(productRef);
    }

    const savedUser = loadUser();
    if (savedUser) {
      const refreshedUser = marketStore.getUserById(savedUser.id);
      if (refreshedUser) {
        setUser(refreshedUser);
        setDefaultView(refreshedUser);
      } else {
        setUser(savedUser);
        setDefaultView(savedUser);
      }
    }
    
    const savedCart = localStorage.getItem('palma_cart');
    if (savedCart) setCart(JSON.parse(savedCart));
  }, []);

  const toggleLang = () => setLang(prev => prev === 'ar' ? 'en' : 'ar');

  const refreshUser = () => {
    if (!user) return;
    const u = marketStore.getUserById(user.id);
    if (u) {
      setUser({...u});
      localStorage.setItem('palma_current_user', JSON.stringify(u));
    }
  };

  const setDefaultView = (u: User) => {
    if (u.role === 'MERCHANT') setCurrentView('dashboard');
    else if (u.role === 'ADMIN') setCurrentView('dashboard');
    else if (u.role === 'BROKER') setCurrentView('dashboard');
    else if (u.role === 'STUDENT') setCurrentView('dashboard');
    else setCurrentView('home');
  };

  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
    localStorage.setItem('palma_current_user', JSON.stringify(loggedInUser));
    setDefaultView(loggedInUser);
  };

  const handleLogout = () => {
    setUser(null);
    setCart([]);
    localStorage.removeItem('palma_current_user');
    setCurrentView('home');
    setPublicState('LANDING');
    setAuthView('LOGIN');
  };

  const addToCart = (product: Product, quantity: number = 1) => {
    setCart(prev => {
      const existing = prev.find(p => p.id === product.id);
      let newCart;
      const price = product.price || product.price_ils || 0;
      
      if (existing) {
        newCart = prev.map(p => p.id === product.id ? { ...p, quantity: p.quantity + quantity } : p);
      } else {
        newCart = [...prev, { ...product, quantity, price }];
      }
      localStorage.setItem('palma_cart', JSON.stringify(newCart));
      return newCart;
    });
  };

  const removeFromCart = (id: string) => {
    setCart(prev => {
      const newCart = prev.filter(p => p.id !== id);
      localStorage.setItem('palma_cart', JSON.stringify(newCart));
      return newCart;
    });
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(prev => {
      const newCart = prev.map(p => {
        if (p.id === id) return { ...p, quantity: Math.max(0, p.quantity + delta) };
        return p;
      }).filter(p => p.quantity > 0);
      localStorage.setItem('palma_cart', JSON.stringify(newCart));
      return newCart;
    });
  };

  const clearCart = () => {
    setCart([]);
    localStorage.removeItem('palma_cart');
  };

  const openAuth = (view: typeof authView) => {
    setAuthView(view);
    setPublicState('AUTH');
  };

  const handleViewProduct = (productId: string) => {
    setSelectedProductId(productId);
    if (user) {
        // If logged in, we rely on the main view switcher
        setCurrentView('product_details');
    } else {
        setPublicState('PRODUCT_DETAILS');
    }
  };

  const renderContent = () => {
    if (!user) {
      if (publicState === 'PRODUCT_DETAILS' && selectedProductId) {
        return (
          <PublicProductDetails 
            lang={lang}
            user={null}
            productId={selectedProductId}
            onBack={() => setPublicState('CATALOG')}
            onLoginClick={() => openAuth('LOGIN')}
            addToCart={addToCart}
          />
        );
      }

      if (publicState === 'BROKER_PAGE' && publicBrokerId) {
        return (
          <PublicBrokerPage 
            lang={lang}
            brokerId={publicBrokerId}
            onBack={() => setPublicState('LANDING')}
            onProductClick={handleViewProduct}
            onLoginClick={() => openAuth('LOGIN')}
            toggleLang={toggleLang}
          />
        );
      }

      if (publicState === 'LANDING') {
        return (
          <PublicWebsite 
            lang={lang}
            toggleLang={toggleLang}
            onLoginClick={() => openAuth('LOGIN')}
            onJoinMerchant={() => openAuth('REGISTER_MERCHANT')}
            onJoinBroker={() => openAuth('REGISTER_BROKER')}
            onExploreProducts={() => setPublicState('CATALOG')}
            onViewProduct={handleViewProduct}
          />
        );
      }
      
      if (publicState === 'CATALOG') {
        return (
          <PublicCatalog 
            onBack={() => setPublicState('LANDING')}
            onLoginClick={() => openAuth('LOGIN')}
            onProductClick={handleViewProduct} 
          />
        );
      }
      
      return <Auth onLogin={handleLogin} initialView={authView} />;
    }

    if ((user.status === 'PENDING' || user.status === 'REJECTED') && user.role !== 'ADMIN') {
      return <PendingReview user={user} onLogout={handleLogout} lang={lang} />;
    }

    return (
      <Layout 
        user={user} 
        lang={lang}
        toggleLang={toggleLang}
        onLogout={handleLogout} 
        activeTab={currentView} 
        onTabChange={(tab) => {
          setCurrentView(tab);
          // Reset selected product if navigating away
          if (tab !== 'product_details') setSelectedProductId(null);
        }}
        cartCount={cart.reduce((a, b) => a + b.quantity, 0)}
      >
        {currentView === 'profile' ? (
          <ProfileView 
            lang={lang}
            user={user}
            onRefresh={refreshUser}
            onViewProduct={(id) => {
               setSelectedProductId(id);
               setCurrentView('product_details');
            }}
          />
        ) : currentView === 'product_details' && selectedProductId ? (
           <PublicProductDetails 
              lang={lang}
              user={user}
              productId={selectedProductId}
              onBack={() => setCurrentView('home')}
              onLoginClick={() => {}} // Already logged in
              onRefresh={refreshUser}
              addToCart={addToCart}
           />
        ) : (
          <>
            {(user.role === 'CUSTOMER') && (
              <div className={'block'}>
                <CustomerView 
                  user={user} 
                  view={currentView === 'orders_customer' ? 'orders' : currentView} 
                  cart={cart}
                  addToCart={addToCart}
                  removeFromCart={removeFromCart}
                  updateQuantity={updateQuantity}
                  clearCart={clearCart}
                  lang={lang}
                  onRefresh={refreshUser}
                  onViewProduct={(id) => {
                      setSelectedProductId(id);
                      setCurrentView('product_details');
                  }}
                  onTabChange={(tab) => {
                      if (tab === 'home' || tab === 'shop') setCurrentView('home');
                      else if (tab === 'cart') setCurrentView('cart');
                      else if (tab === 'orders') setCurrentView('orders_customer');
                      else setCurrentView(tab);
                  }}
                />
              </div>
            )}

            {user.role === 'STUDENT' && (
                <StudentView 
                  user={user} 
                  onRefresh={refreshUser} 
                />
            )}

            {user.role === 'MERCHANT' && (
              <MerchantView user={user} view={currentView} />
            )}
            
            {user.role === 'ADMIN' && (
                <AdminView />
            )}

            {user.role === 'BROKER' && (
              <BrokerView 
                user={user} 
                lang={lang}
                activeTab={currentView}
                onTabChange={setCurrentView}
                onRefresh={refreshUser}
              />
            )}
          </>
        )}
      </Layout>
    );
  };

  return (
    <ToastProvider>
      {renderContent()}
    </ToastProvider>
  );
};

export default App;
