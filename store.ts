
import { Role, User, Product, Order, OrderItem, MerchantProfile, ActionResponse, PaymentMethod, OrderStatus, SharedProduct, Review, Notification, CommissionRecord, WithdrawalRequest, CommissionStatus, Transaction } from './types';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import { MOCK_USERS, MOCK_MERCHANT_PROFILES, MOCK_PRODUCTS, MOCK_ORDERS, MOCK_ORDER_ITEMS } from './lib/mockData';
import { uploadImage } from './services/cloudinaryService';

// Helper for hashing passwords (SHA-256)
async function hashPassword(password: string): Promise<string> {
  const msgBuffer = new TextEncoder().encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Data Mapping Helpers (Frontend <-> DB)
function toDbUser(user: User): any {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    role: user.role,
    status: user.status,
    is_approved: user.isApproved,
    password: user.password,
    city: user.city,
    city_id: user.cityId,
    village_id: user.villageId,
    company_name: user.companyName,
    university: user.university,
    logo_url: user.logoUrl,
    profile_image: user.profile_image,
    bio: user.bio,
    balance: user.balance,
    clicks: user.clicks,
    registration_date: user.registration_date,
    created_at: user.createdAt ? new Date(user.createdAt).toISOString() : new Date().toISOString(),
  };
}

function fromDbUser(row: any): User {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    phone: row.phone,
    role: row.role as any,
    status: row.status as any,
    isApproved: row.is_approved,
    password: row.password,
    city: row.city,
    cityId: row.city_id,
    villageId: row.village_id,
    companyName: row.company_name,
    university: row.university,
    logoUrl: row.logo_url,
    profile_image: row.profile_image,
    bio: row.bio,
    balance: row.balance,
    clicks: row.clicks,
    registration_date: row.registration_date,
    createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
  };
}

// Mock Payment Processor
export const paymentProcessor = {
  processDigitalPayment: async (method: string, amount: number) => {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    // Simulate successful transaction
    return { success: true, transactionId: `TXN-${Date.now()}` };
  }
};

class Store {
  private users: User[] = [];
  private merchantProfiles: MerchantProfile[] = [];
  private products: Product[] = [];
  private orders: Order[] = [];
  private orderItems: OrderItem[] = [];
  private sharedProducts: SharedProduct[] = [];
  private reviews: Review[] = [];
  private notifications: Notification[] = [];
  private commissions: CommissionRecord[] = [];
  private withdrawals: WithdrawalRequest[] = [];
  private transactions: Transaction[] = [];
  
  private currentReferralId: string | null = null;

  constructor() {
    // 1. Load any persisted state from LocalStorage
    this.loadFromLocalStorage();
    
    // 2. If LocalStorage was empty (first run), populate with Rich Mock Data
    this.ensureMockData();
  }

  // --- Persistence Strategy ---
  private saveToLocalStorage() {
    const tables = {
      users: this.users,
      merchant_profiles: this.merchantProfiles,
      products: this.products,
      orders: this.orders,
      order_items: this.orderItems,
      shared_products: this.sharedProducts,
      reviews: this.reviews,
      notifications: this.notifications,
      commissions: this.commissions,
      withdrawals: this.withdrawals,
      transactions: this.transactions
    };
    Object.entries(tables).forEach(([key, val]) => {
      localStorage.setItem(`palma_${key}`, JSON.stringify(val));
    });
  }

  private loadFromLocalStorage() {
    const keys = ['users', 'merchant_profiles', 'products', 'orders', 'order_items', 'shared_products', 'reviews', 'notifications', 'commissions', 'withdrawals', 'transactions'];
    keys.forEach(key => {
      try {
        const saved = localStorage.getItem(`palma_${key}`);
        if (saved) {
           const parsed = JSON.parse(saved);
           if (key === 'merchant_profiles') this.merchantProfiles = parsed;
           else if (key === 'shared_products') this.sharedProducts = parsed;
           else if (key === 'order_items') this.orderItems = parsed;
           else (this as any)[key] = parsed;
        }
      } catch (e) {
        console.warn(`[PALMA] Storage read error for ${key}`, e);
      }
    });
  }

  private ensureMockData() {
    if (this.users.length === 0) {
      this.users = [...MOCK_USERS];
      this.merchantProfiles = [...MOCK_MERCHANT_PROFILES];
    }
    if (this.products.length === 0) {
      this.products = [...MOCK_PRODUCTS];
    }
    this.saveToLocalStorage();
  }

  // --- Hybrid Auth: Real Supabase + Fallback Mocks ---

  async login(email: string, password: string): Promise<ActionResponse<{ user: User; token: string }>> {
    try {
      const mockUser = MOCK_USERS.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (mockUser) {
        if (password === 'password' || password === mockUser.password) {
           if (!this.users.find(u => u.id === mockUser.id)) {
             this.users.push(mockUser);
             this.saveToLocalStorage();
           }
           return { success: true, data: { user: mockUser, token: 'mock-token' } };
        }
        return { success: false, error: 'Invalid password' };
      }

      if (supabase && isSupabaseConfigured) {
        const { data: dbUser, error } = await supabase
          .from('users')
          .select('*')
          .eq('email', email)
          .maybeSingle();

        if (error) {
          console.error("Supabase Login Error:", error);
          return { success: false, error: 'Database connection error' };
        }

        if (dbUser) {
          const inputHash = await hashPassword(password);
          const mappedUser = fromDbUser(dbUser);

          if (mappedUser.password === inputHash) {
            const existingIdx = this.users.findIndex(u => u.id === mappedUser.id);
            if (existingIdx >= 0) {
              this.users[existingIdx] = mappedUser;
            } else {
              this.users.push(mappedUser);
            }
            this.saveToLocalStorage();
            
            return { success: true, data: { user: mappedUser, token: 'supabase-token' } };
          } else {
            return { success: false, error: 'Invalid credentials' };
          }
        }
      }

      return { success: false, error: 'User not found' };
    } catch (e: any) {
      return { success: false, error: e.message || 'Login failed' };
    }
  }

  async registerCustomer(data: any): Promise<ActionResponse<{ user: User; token: string }>> {
    return this._genericRegister({
      ...data,
      role: Role.CUSTOMER,
      status: 'PENDING',
      isApproved: false
    });
  }

  async registerMerchant(data: any): Promise<ActionResponse<{ user: User; token: string }>> {
    const userRes = await this._genericRegister({
      ...data,
      role: Role.MERCHANT,
      status: 'PENDING',
      isApproved: false,
      name: data.owner_name,
      companyName: data.business_name,
      city: data.city, // City Name (Legacy)
      cityId: data.city_id,
      villageId: data.village_id
    });

    if (!userRes.success || !userRes.data) return userRes;

    if (supabase && isSupabaseConfigured) {
      const profile: MerchantProfile = {
        id: crypto.randomUUID(),
        user_id: userRes.data.user.id,
        business_name: data.business_name,
        phone: data.phone,
        city: data.city,
        city_id: data.city_id,
        village_id: data.village_id,
        region_id: data.region_id,
        business_description: '',
        logo_url: data.logo_url || ''
      };
      
      const { error } = await supabase.from('merchant_profiles').insert([profile]);
      if (error) {
        console.error("Failed to create merchant profile:", error);
      } else {
        this.merchantProfiles.push(profile);
        this.saveToLocalStorage();
      }
    }

    return userRes;
  }

  async registerBroker(data: any): Promise<ActionResponse<{ user: User; token: string }>> {
    return this._genericRegister({
      ...data,
      role: Role.BROKER,
      status: 'PENDING',
      isApproved: false,
      companyName: data.company_name,
      cityId: data.city_id,
      villageId: data.village_id,
      city: data.city
    });
  }

  async registerStudent(data: any): Promise<ActionResponse<{ user: User; token: string }>> {
    return this._genericRegister({
      ...data,
      role: Role.STUDENT,
      status: 'PENDING',
      isApproved: false,
      university: data.university
    });
  }

  private async _genericRegister(userData: any): Promise<ActionResponse<{ user: User; token: string }>> {
    try {
      const hashedPassword = await hashPassword(userData.password);
      
      const newUser: User = {
        id: crypto.randomUUID(),
        email: userData.email,
        name: userData.name,
        phone: userData.phone,
        role: userData.role,
        status: userData.status,
        isApproved: userData.isApproved,
        password: hashedPassword, 
        city: userData.city,
        cityId: userData.cityId,
        villageId: userData.villageId,
        companyName: userData.companyName,
        university: userData.university,
        registration_date: new Date().toISOString(),
        createdAt: Date.now(),
        logoUrl: userData.logo_url
      };

      if (supabase && isSupabaseConfigured) {
        const dbUser = toDbUser(newUser);
        const { error } = await supabase.from('users').insert([dbUser]);
        if (error) {
          if (error.code === '23505') return { success: false, error: 'Email already exists' };
          throw error;
        }
      }

      this.users.push(newUser);
      this.saveToLocalStorage();

      return { success: true, data: { user: newUser, token: 'session-token' } };

    } catch (e: any) {
      console.error("Registration Error:", e);
      return { success: false, error: e.message || 'Registration failed' };
    }
  }

  getProducts() { return this.products; }
  getOrders() { return this.orders; }
  getUsers() { return this.users; }
  getOrderItems() { return this.orderItems; }
  getReviewsForProduct(productId: string) { return this.reviews.filter(r => r.product_id === productId || r.productId === productId); }
  
  getMerchantNameByUserId(userId: string) {
    const p = this.merchantProfiles.find(p => p.user_id === userId);
    if (p) return p.business_name;
    const u = this.users.find(u => u.id === userId);
    return u ? (u.companyName || u.name) : 'Unknown Merchant';
  }

  getUserById(id: string) { return this.users.find(u => u.id === id); }
  getMerchantProfileByUserId(userId: string) { return this.merchantProfiles.find(p => p.user_id === userId); }

  async addProduct(merchantId: string, data: Partial<Product>): Promise<ActionResponse<Product>> {
    const newProduct: Product = {
      id: `PRD-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
      merchant_id: merchantId,
      merchantId: merchantId, 
      merchantName: this.getMerchantNameByUserId(merchantId),
      name: data.name || '',
      description: data.description || '',
      price_ils: Number(data.price_ils) || Number(data.price) || 0,
      price: Number(data.price_ils) || Number(data.price) || 0,
      stock: Number(data.stock) || 0,
      image_url: data.image_url || data.imageUrl || '',
      imageUrl: data.image_url || data.imageUrl || '',
      images: data.images || [],
      category: data.category || 'other',
      created_at: new Date().toISOString(),
      createdAt: Date.now(),
      isActive: true,
      is_bestseller: data.is_bestseller,
      rating: 0,
      reviewCount: 0
    };
    
    this.products.push(newProduct);
    this.saveToLocalStorage();
    return { success: true, data: newProduct };
  }

  deleteProduct(id: string) {
    this.products = this.products.filter(p => p.id !== id);
    this.saveToLocalStorage();
  }

  async placeOrder(productId: string, userId: string, paymentMethod: PaymentMethod, shippingDetails: any): Promise<ActionResponse<Order>> {
    const product = this.products.find(p => p.id === productId);
    if (!product) return { success: false, error: 'Product not found' };

    const orderId = `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const newOrder: Order = {
        id: orderId,
        customer_id: userId,
        customerId: userId,
        merchantId: product.merchant_id || product.merchantId,
        items: [{ ...product, quantity: 1, price: product.price || product.price_ils || 0 }],
        totalAmount: product.price || product.price_ils || 0,
        total_price_ils: product.price || product.price_ils || 0,
        status: OrderStatus.PENDING,
        shipping_name: shippingDetails.fullName,
        shipping_phone: shippingDetails.phone,
        shipping_address: shippingDetails.address,
        shippingAddress: {
            cityId: shippingDetails.cityId,
            cityName: shippingDetails.cityName,
            villageId: shippingDetails.villageId,
            villageName: shippingDetails.villageName,
            addressDetails: shippingDetails.address,
            phone: shippingDetails.phone,
            regionId: shippingDetails.regionId
        },
        payment_method: paymentMethod,
        date: new Date().toISOString(),
        createdAt: Date.now()
    };
    
    const newItem: OrderItem = {
        id: `ITM-${Date.now()}`,
        order_id: orderId,
        product_id: product.id,
        quantity: 1,
        price: product.price || product.price_ils || 0
    };

    this.orders.push(newOrder);
    this.orderItems.push(newItem);
    this.saveToLocalStorage();
    
    return { success: true, data: newOrder };
  }

  async updateOrderShipment(orderId: string, flRes: any) {
    const order = this.orders.find(o => o.id === orderId);
    if (order) {
      order.delivery_id = flRes.shipmentId;
      order.shipmentId = flRes.shipmentId;
      order.barcode_image = flRes.barcodeImage;
      order.barcodeImage = flRes.barcodeImage;
      order.expected_delivery_date = flRes.expectedDeliveryDate;
      order.status = 'SHIPPED';
      order.delivery_status = 'READY_FOR_PICKUP';
      order.trackingNumber = flRes.trackingNumber;
      this.saveToLocalStorage();
    }
  }

  async updateLocalOrderStatus(orderId: string, status: string) {
    const order = this.orders.find(o => o.id === orderId);
    if (order) {
      order.delivery_status = status;
      if (status === 'CANCELLED') order.status = OrderStatus.CANCELLED;
      if (status === 'DELIVERED') order.status = OrderStatus.DELIVERED;
      this.saveToLocalStorage();
    }
  }

  saveOrder(order: Order) {
    const index = this.orders.findIndex(o => o.id === order.id);
    if (index >= 0) {
      this.orders[index] = order;
    } else {
      this.orders.push(order);
    }
    this.saveToLocalStorage();
  }

  saveUser(user: User) {
    const index = this.users.findIndex(u => u.id === user.id);
    if (index >= 0) {
      this.users[index] = user;
    } else {
      this.users.push(user);
    }
    this.saveToLocalStorage();
  }

  addReview(userId: string, productId: string, rating: number, comment: string): boolean {
    if (this.reviews.find(r => r.userId === userId && r.productId === productId)) return false;
    
    const user = this.getUserById(userId);
    const newReview: Review = {
      id: `REV-${Date.now()}`,
      product_id: productId,
      productId: productId,
      customer_id: userId,
      userId: userId,
      customer_name: user?.name || 'Customer',
      rating,
      comment,
      date: new Date().toISOString(),
      createdAt: Date.now()
    };
    
    this.reviews.push(newReview);
    
    const product = this.products.find(p => p.id === productId);
    if (product) {
      const productReviews = this.reviews.filter(r => r.productId === productId);
      const avg = productReviews.reduce((sum, r) => sum + r.rating, 0) / productReviews.length;
      product.rating = avg;
      product.reviewCount = productReviews.length;
    }

    this.saveToLocalStorage();
    return true;
  }

  getAllUniqueCategories() {
    return Array.from(new Set(this.products.map(p => p.category)));
  }

  getAllApprovedMerchants() {
    return this.users.filter(u => u.role === 'MERCHANT' && u.status === 'APPROVED');
  }

  getFilteredProducts(filters: { searchTerm?: string; minPrice?: number; maxPrice?: number; minRating?: number; sortBy?: string; merchantId?: string; categoryId?: string; }) {
    let result = this.products.filter(p => p.isActive !== false);

    if (filters.merchantId && filters.merchantId !== 'all') {
      result = result.filter(p => p.merchantId === filters.merchantId || p.merchant_id === filters.merchantId);
    }
    if (filters.categoryId && filters.categoryId !== 'all') {
      result = result.filter(p => p.category === filters.categoryId);
    }
    if (filters.searchTerm) {
      const term = filters.searchTerm.toLowerCase();
      result = result.filter(p => p.name.toLowerCase().includes(term) || p.description.toLowerCase().includes(term));
    }
    if (filters.minPrice !== undefined) result = result.filter(p => (p.price || p.price_ils || 0) >= filters.minPrice!);
    if (filters.maxPrice !== undefined) result = result.filter(p => (p.price || p.price_ils || 0) <= filters.maxPrice!);
    if (filters.minRating !== undefined) result = result.filter(p => (p.rating || 0) >= filters.minRating!);

    if (filters.sortBy) {
      switch (filters.sortBy) {
        case 'price_asc': result.sort((a, b) => (a.price || 0) - (b.price || 0)); break;
        case 'price_desc': result.sort((a, b) => (b.price || 0) - (a.price || 0)); break;
        case 'newest': result.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)); break;
        case 'rating_desc': result.sort((a, b) => (b.rating || 0) - (a.rating || 0)); break;
      }
    }
    return result;
  }

  getProductRating(id: string) {
    const p = this.products.find(x => x.id === id);
    return { average: p?.rating || 0, count: p?.reviewCount || 0 };
  }

  async uploadImage(file: File, folder: string): Promise<{ url?: string; error?: string }> {
    try {
      const url = await uploadImage(file);
      return { url };
    } catch (e: any) {
      return { error: e.message };
    }
  }

  updateUserProfile(userId: string, data: Partial<User>) {
    const user = this.users.find(u => u.id === userId);
    if (user) {
      Object.assign(user, data);
      this.saveToLocalStorage();
    }
  }

  updateMerchantProfile(userId: string, data: Partial<MerchantProfile>) {
    const profile = this.merchantProfiles.find(p => p.user_id === userId);
    if (profile) {
      Object.assign(profile, data);
      this.saveToLocalStorage();
    }
  }

  setReferral(id: string | null) { this.currentReferralId = id; }
  getCommissions() { return this.commissions; }
  getSharedProducts(userId: string) { return this.sharedProducts.filter(sp => sp.broker_id === userId); }
  incrementClicks(userId: string) {
    const u = this.users.find(x => x.id === userId);
    if (u) { u.clicks = (u.clicks || 0) + 1; this.saveToLocalStorage(); }
  }
  requestWithdrawal(userId: string, amount: number) {
    const req: WithdrawalRequest = { id: crypto.randomUUID(), userId, amount, status: 'PENDING', date: new Date().toISOString() };
    this.withdrawals.push(req);
    this.saveToLocalStorage();
  }
  getWithdrawals() { return this.withdrawals; }
  updateWithdrawalStatus(id: string, status: 'APPROVED'|'REJECTED') {
    const w = this.withdrawals.find(x => x.id === id);
    if(w) { w.status = status; this.saveToLocalStorage(); }
  }
}

export const marketStore = new Store();
