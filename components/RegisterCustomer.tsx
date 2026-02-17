
import React, { useState, useEffect } from 'react';
import { User } from '../types';
import { userService } from '../services/userService';
import { translations } from '../translations';
import Logo from './Logo';
import { User as UserIcon, Mail, Phone, Lock, ArrowRight, ArrowLeft, CheckCircle } from 'lucide-react';
import { useToast } from './ToastProvider';

interface RegisterCustomerProps {
  onRegister: (user: User) => void;
  onBackToLogin: () => void;
}

const generateId = () => Math.random().toString(36).substring(2, 15);

const RegisterCustomer: React.FC<RegisterCustomerProps> = ({ onRegister, onBackToLogin }) => {
  // Dynamic Language Detection
  const [lang, setLang] = useState<'ar' | 'en'>('ar');
  const { showToast } = useToast();
  
  useEffect(() => {
    const currentLang = document.documentElement.lang === 'en' ? 'en' : 'ar';
    setLang(currentLang);
  }, []);

  const t = translations[lang]; // Get correct translation object
  const isRtl = lang === 'ar';

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: ''
  });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    // Validation
    if (!formData.name || !formData.email || !formData.password || !formData.phone) {
      const msg = lang === 'en' ? 'All fields are required' : 'جميع الحقول مطلوبة';
      setError(msg);
      showToast(msg, 'warning');
      setLoading(false);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      const msg = lang === 'en' ? 'Passwords do not match' : 'كلمات المرور غير متطابقة';
      setError(msg);
      showToast(msg, 'error');
      setLoading(false);
      return;
    }

    if (formData.password.length < 6) {
      const msg = lang === 'en' ? 'Password must be at least 6 characters' : 'كلمة المرور يجب أن تكون 6 خانات على الأقل';
      setError(msg);
      showToast(msg, 'warning');
      setLoading(false);
      return;
    }

    const newUser: User = {
      id: generateId(),
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      role: 'CUSTOMER',
      status: 'APPROVED',
      createdAt: Date.now(),
    };

    // Pass password to service for persistence
    const result = await userService.register(newUser, formData.password);

    if (result.success) {
      showToast(t.common.success, 'success');
      onRegister(newUser);
    } else {
      const msg = result.error || (lang === 'en' ? 'Registration failed' : 'فشل التسجيل');
      setError(msg);
      showToast(msg, 'error');
    }
    setLoading(false);
  };

  // Helper for Input Field
  const InputField = ({ 
    name, 
    type = "text", 
    label, 
    placeholder, 
    icon: Icon 
  }: { name: string, type?: string, label: string, placeholder: string, icon: any }) => (
    <div className="space-y-2 group">
      <label className={`text-[10px] font-black uppercase tracking-widest transition-colors duration-300 ${focusedField === name ? 'text-palma-primary' : 'text-slate-400'}`}>
        {label}
      </label>
      <div className={`relative flex items-center bg-slate-50 border-2 rounded-2xl transition-all duration-300 ${focusedField === name ? 'border-palma-primary bg-white shadow-soft' : 'border-transparent hover:bg-slate-100'}`}>
        <div className={`p-4 ${focusedField === name ? 'text-palma-primary' : 'text-slate-400'}`}>
          <Icon className="w-5 h-5 transition-colors" />
        </div>
        <input 
          required 
          type={type} 
          name={name} 
          className="w-full bg-transparent p-4 pl-0 rtl:pr-0 rtl:pl-4 text-sm font-bold text-slate-900 outline-none placeholder:text-slate-300 placeholder:font-normal"
          placeholder={placeholder}
          value={formData[name as keyof typeof formData]} 
          onChange={handleChange}
          onFocus={() => setFocusedField(name)}
          onBlur={() => setFocusedField(null)}
        />
        {formData[name as keyof typeof formData] && focusedField !== name && !error && (
          <div className="pr-4 rtl:pl-4 text-emerald-500 animate-in zoom-in">
            <CheckCircle className="w-4 h-4" />
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-white font-sans text-slate-900" dir={isRtl ? 'rtl' : 'ltr'}>
      
      {/* Left Side: Form */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center p-8 sm:p-16 lg:p-24 relative z-10">
        <div className="max-w-md w-full mx-auto space-y-10 animate-in slide-in-from-bottom-8 duration-700">
          
          {/* Header */}
          <div className="space-y-3">
            <div className="inline-block mb-4" onClick={onBackToLogin}>
               <Logo size="small" />
            </div>
            <h1 className="text-4xl font-black text-palma-navy tracking-tight leading-tight">
              {lang === 'en' ? 'Create Account' : 'إنشاء حساب جديد'}
            </h1>
            <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">
              {t.auth.customerSubtitle}
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-4 bg-red-50 border border-red-100 text-red-600 text-xs font-bold rounded-2xl flex items-center gap-3 animate-in shake">
              <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <InputField 
              name="name" 
              label={t.auth.name} 
              placeholder={lang === 'en' ? "Your full name" : "الاسم الكامل"} 
              icon={UserIcon} 
            />
            
            <InputField 
              name="email" 
              type="email"
              label={t.auth.email} 
              placeholder="name@example.com" 
              icon={Mail} 
            />

            <InputField 
              name="phone" 
              type="tel"
              label={t.auth.phone} 
              placeholder="05x-xxxxxxx" 
              icon={Phone} 
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <InputField 
                name="password" 
                type="password"
                label={t.auth.password} 
                placeholder="••••••••" 
                icon={Lock} 
              />
              <InputField 
                name="confirmPassword" 
                type="password"
                label={lang === 'en' ? 'Confirm Password' : 'تأكيد كلمة المرور'} 
                placeholder="••••••••" 
                icon={Lock} 
              />
            </div>

            <div className="pt-6 space-y-6">
              <button 
                type="submit" 
                disabled={loading} 
                className="w-full py-5 bg-palma-primary text-white rounded-2xl font-black uppercase text-[11px] tracking-widest shadow-xl shadow-palma-primary/30 hover:bg-emerald-800 hover:scale-[1.01] transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-3 group"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    {lang === 'en' ? 'Sign Up Now' : 'تسجيل الحساب'}
                    {isRtl ? <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> : <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />}
                  </>
                )}
              </button>

              <button 
                type="button" 
                onClick={onBackToLogin} 
                className="w-full text-center text-xs font-bold text-slate-400 hover:text-palma-navy transition-colors uppercase tracking-wider"
              >
                {t.common.back}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Right Side: Visual (Desktop Only) */}
      <div className="hidden lg:block lg:w-1/2 relative overflow-hidden bg-palma-navy">
        <div className="absolute inset-0 bg-gradient-to-br from-palma-navy via-palma-navy to-palma-primary opacity-90 z-10" />
        <img 
          src="https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=2070&auto=format&fit=crop" 
          className="absolute inset-0 w-full h-full object-cover mix-blend-overlay opacity-50 z-0"
          alt="Shopping Lifestyle"
        />
        
        {/* Floating Elements */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 text-center text-white space-y-8 max-w-lg">
           <div className="w-24 h-24 bg-white/10 backdrop-blur-md rounded-[2rem] flex items-center justify-center mx-auto border border-white/20 shadow-2xl">
              <span className="text-5xl">✨</span>
           </div>
           <div>
             <h2 className="text-5xl font-black tracking-tighter mb-4 leading-tight">
               {lang === 'en' ? 'Join the Exclusive Marketplace' : 'انضم إلى السوق الحصري'}
             </h2>
             <p className="text-white/70 text-sm font-medium leading-relaxed">
               {lang === 'en' 
                 ? 'Access thousands of premium products from top-rated local merchants.' 
                 : 'تمتع بالوصول إلى آلاف المنتجات المميزة من أفضل التجار المحليين.'}
             </p>
           </div>
           
           {/* Abstract Decoration */}
           <div className="flex justify-center gap-2 pt-8 opacity-50">
              <div className="w-2 h-2 rounded-full bg-white animate-bounce" style={{ animationDelay: '0s' }}></div>
              <div className="w-2 h-2 rounded-full bg-white animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              <div className="w-2 h-2 rounded-full bg-white animate-bounce" style={{ animationDelay: '0.4s' }}></div>
           </div>
        </div>
      </div>

    </div>
  );
};

export default RegisterCustomer;
