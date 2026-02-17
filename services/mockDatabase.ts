
import { User, Product, Order, Review, Transaction } from '../types';

// Initial Mock Data (kept same as before, just ensuring transactions handling)
const MOCK_ADMIN: User = {
  id: 'admin-1',
  email: 'admin@palma.com',
  name: 'Palma Admin',
  phone: '0599000000',
  role: 'ADMIN',
  status: 'APPROVED',
  createdAt: Date.now(),
};

const MOCK_MERCHANT: User = {
  id: 'merchant-1',
  email: 'merchant@store.com',
  name: 'Fashion Store',
  phone: '0599111111',
  role: 'MERCHANT',
  status: 'APPROVED',
  createdAt: Date.now(),
};

const MOCK_BROKER: User = {
  id: 'broker-1',
  email: 'broker@deals.com',
  name: 'Best Deals Broker',
  phone: '0599222222',
  role: 'BROKER',
  status: 'APPROVED',
  createdAt: Date.now(),
};

const MOCK_STUDENT: User = {
  id: 'student-1',
  email: 'student@uni.edu',
  name: 'Ali Student',
  phone: '0599333333',
  role: 'STUDENT',
  status: 'APPROVED',
  createdAt: Date.now(),
};

const MOCK_PRODUCTS: Product[] = [
  {
    id: 'p1',
    merchantId: 'merchant-1',
    merchantName: 'Fashion Store',
    name: 'جاكيت شتوي أنيق',
    description: 'جاكيت مقاوم للماء مبطن بالفرو عالي الجودة مناسب للأجواء الباردة. يتميز بتصميم عصري وجيوب متعددة.',
    shortDescription: 'جاكيت شتوي مبطن',
    price: 150,
    discount: 10,
    category: 'ملابس',
    stock: 20,
    sku: 'JKT-001',
    weight: 1.5,
    dimensions: '40x30x10',
    tags: ['شتوي', 'ملابس', 'جاكيت', 'موضة'],
    isActive: true,
    rating: 5,
    reviewCount: 1,
    imageUrl: 'https://images.unsplash.com/photo-1551028919-ac66c5f8b6b9?w=400&q=80',
    images: ['https://images.unsplash.com/photo-1551028919-ac66c5f8b6b9?w=400&q=80'],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    id: 'p2',
    merchantId: 'merchant-1',
    merchantName: 'Fashion Store',
    name: 'حذاء رياضي مريح',
    description: 'حذاء للمشي والجري بتصميم عصري ونعل طبي لراحة القدمين طوال اليوم.',
    shortDescription: 'حذاء رياضي طبي',
    price: 220,
    category: 'أحذية',
    stock: 10,
    sku: 'SH-002',
    weight: 0.8,
    dimensions: '30x20x12',
    tags: ['رياضة', 'أحذية', 'مريح'],
    isActive: true,
    rating: 0,
    reviewCount: 0,
    imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&q=80',
    images: ['https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&q=80'],
    createdAt: Date.now(),
  },
  {
    id: 'p3',
    merchantId: 'merchant-1',
    merchantName: 'Fashion Store',
    name: 'حقيبة جلدية',
    description: 'حقيبة مصنوعة يدوياً من الجلد الطبيعي الفاخر، مناسبة للعمل والسفر.',
    shortDescription: 'حقيبة جلد طبيعي',
    price: 350,
    category: 'إكسسوارات',
    stock: 0,
    sku: 'BG-003',
    weight: 1.2,
    dimensions: '35x25x15',
    tags: ['جلد', 'حقائب', 'يدوي'],
    isActive: true,
    rating: 4,
    reviewCount: 1,
    imageUrl: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=400&q=80',
    images: ['https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=400&q=80'],
    createdAt: Date.now(),
  },
  {
    id: 'p4',
    merchantId: 'merchant-1',
    merchantName: 'Fashion Store',
    name: 'ساعة كلاسيكية',
    description: 'ساعة يد كلاسيكية بحزام جلدي، مقاومة للماء.',
    shortDescription: 'ساعة يد',
    price: 120,
    category: 'إكسسوارات',
    stock: 5,
    sku: 'WT-004',
    weight: 0.2,
    dimensions: '10x10x5',
    tags: ['ساعات', 'اكسسوارات'],
    isActive: false,
    rating: 0,
    reviewCount: 0,
    imageUrl: 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=400&q=80',
    images: ['https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=400&q=80'],
    createdAt: Date.now(),
  },
];

const MOCK_REVIEWS: Review[] = [
  {
    id: 'r1',
    productId: 'p1',
    userId: 'cust-1',
    userName: 'Ahmed Ali',
    rating: 5,
    reviewText: 'منتج رائع وجودة ممتازة! أنصح به بشدة.',
    createdAt: Date.now() - 100000,
  }
];

class MockDatabase {
  private usersKey = 'palma_users';
  private productsKey = 'palma_products';
  private ordersKey = 'palma_orders';
  private reviewsKey = 'palma_reviews';
  private transactionsKey = 'palma_transactions';

  constructor() {
    this.init();
  }

  private init() {
    if (!localStorage.getItem(this.usersKey)) {
      localStorage.setItem(this.usersKey, JSON.stringify([MOCK_ADMIN, MOCK_MERCHANT, MOCK_BROKER, MOCK_STUDENT]));
    }
    if (!localStorage.getItem(this.productsKey)) {
      localStorage.setItem(this.productsKey, JSON.stringify(MOCK_PRODUCTS));
    }
    if (!localStorage.getItem(this.ordersKey)) {
      localStorage.setItem(this.ordersKey, JSON.stringify([]));
    }
    if (!localStorage.getItem(this.reviewsKey)) {
      localStorage.setItem(this.reviewsKey, JSON.stringify(MOCK_REVIEWS));
    }
    if (!localStorage.getItem(this.transactionsKey)) {
      localStorage.setItem(this.transactionsKey, JSON.stringify([]));
    }
  }

  // User Methods
  getUsers(): User[] {
    return JSON.parse(localStorage.getItem(this.usersKey) || '[]');
  }

  saveUser(user: User) {
    const users = this.getUsers();
    const index = users.findIndex(u => u.id === user.id);
    if (index >= 0) {
      users[index] = user;
    } else {
      users.push(user);
    }
    localStorage.setItem(this.usersKey, JSON.stringify(users));
  }

  findUserByEmail(email: string): User | undefined {
    return this.getUsers().find(u => u.email === email);
  }

  // Product Methods
  getProducts(): Product[] {
    return JSON.parse(localStorage.getItem(this.productsKey) || '[]');
  }

  saveProduct(product: Product) {
    const products = this.getProducts();
    const index = products.findIndex(p => p.id === product.id);
    if (index >= 0) {
      products[index] = product;
    } else {
      products.push(product);
    }
    localStorage.setItem(this.productsKey, JSON.stringify(products));
  }

  deleteProduct(id: string) {
    const products = this.getProducts().filter(p => p.id !== id);
    localStorage.setItem(this.productsKey, JSON.stringify(products));
  }

  // Order Methods
  getOrders(): Order[] {
    return JSON.parse(localStorage.getItem(this.ordersKey) || '[]');
  }

  saveOrder(order: Order) {
    const orders = this.getOrders();
    const index = orders.findIndex(o => o.id === order.id);
    if (index >= 0) {
      orders[index] = order;
    } else {
      orders.push(order);
    }
    localStorage.setItem(this.ordersKey, JSON.stringify(orders));
  }

  // Review Methods
  getReviews(productId?: string): Review[] {
    const allReviews: Review[] = JSON.parse(localStorage.getItem(this.reviewsKey) || '[]');
    if (productId) {
      return allReviews.filter(r => r.productId === productId);
    }
    return allReviews;
  }

  addReview(review: Review) {
    const reviews = this.getReviews();
    reviews.push(review);
    localStorage.setItem(this.reviewsKey, JSON.stringify(reviews));

    const products = this.getProducts();
    const productIndex = products.findIndex(p => p.id === review.productId);
    if (productIndex >= 0) {
      const productReviews = reviews.filter(r => r.productId === review.productId);
      const totalRating = productReviews.reduce((sum, r) => sum + r.rating, 0);
      products[productIndex].rating = totalRating / productReviews.length;
      products[productIndex].reviewCount = productReviews.length;
      localStorage.setItem(this.productsKey, JSON.stringify(products));
    }
  }

  // Transaction Methods
  getTransactions(): Transaction[] {
    return JSON.parse(localStorage.getItem(this.transactionsKey) || '[]');
  }

  saveTransaction(transaction: Transaction) {
    const transactions = this.getTransactions();
    transactions.push(transaction);
    localStorage.setItem(this.transactionsKey, JSON.stringify(transactions));
  }
}

export const db = new MockDatabase();
