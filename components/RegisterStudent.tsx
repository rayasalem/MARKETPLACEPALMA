
import React, { useState } from 'react';
import { User } from '../types';
import { userService } from '../services/userService';
import { t } from '../translations';
import Logo from './Logo';
import { useToast } from './ToastProvider';

interface RegisterStudentProps {
  onRegister: (user: User) => void;
  onBackToLogin: () => void;
}

const generateId = () => Math.random().toString(36).substring(2, 15);

const RegisterStudent: React.FC<RegisterStudentProps> = ({ onRegister, onBackToLogin }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    university: '',
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (!formData.name || !formData.email || !formData.password || !formData.phone || !formData.university) {
      setError('جميع الحقول مطلوبة');
      showToast('جميع الحقول مطلوبة', 'warning');
      setLoading(false);
      return;
    }

    const newUser: User = {
      id: generateId(),
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      university: formData.university,
      role: 'STUDENT',
      status: 'APPROVED',
      createdAt: Date.now(),
    };

    // Pass password to service for persistence
    const result = await userService.register(newUser, formData.password);

    if (result.success) {
      showToast(t.common.success, 'success');
      onRegister(newUser);
    } else {
      const msg = result.error || 'فشل التسجيل';
      setError(msg);
      showToast(msg, 'error');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-6 py-20" dir="rtl">
      <div className="max-w-md w-full bg-white p-12 rounded-[2rem] shadow-2xl border border-slate-100 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="text-center mb-10">
          <div className="flex justify-center mb-6">
            <Logo size="medium" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 leading-tight">
            {t.roles.STUDENT}
          </h1>
          <p className="text-slate-400 font-bold text-[10px] uppercase mt-2">
            {t.auth.studentSubtitle}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 text-right">
          {error && <div className="p-4 bg-red-50 text-red-600 text-[10px] font-black rounded-2xl text-center uppercase">{error}</div>}

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase text-slate-500">{t.auth.name}</label>
            <input required name="name" className="w-full p-4 rounded-2xl border border-slate-100 bg-slate-50 text-sm focus:ring-2 focus:ring-palma-primary outline-none" value={formData.name} onChange={handleChange} />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase text-slate-500">{t.auth.email}</label>
            <input required type="email" name="email" className="w-full p-4 rounded-2xl border border-slate-100 bg-slate-50 text-sm focus:ring-2 focus:ring-palma-primary outline-none" value={formData.email} onChange={handleChange} />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase text-slate-500">{t.auth.phone}</label>
            <input required name="phone" className="w-full p-4 rounded-2xl border border-slate-100 bg-slate-50 text-sm focus:ring-2 focus:ring-palma-primary outline-none" value={formData.phone} onChange={handleChange} />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase text-slate-500">{t.auth.university}</label>
            <input required name="university" className="w-full p-4 rounded-2xl border border-slate-100 bg-slate-50 text-sm focus:ring-2 focus:ring-palma-primary outline-none" value={formData.university} onChange={handleChange} />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase text-slate-500">{t.auth.password}</label>
            <input required type="password" name="password" className="w-full p-4 rounded-2xl border border-slate-100 bg-slate-50 text-sm focus:ring-2 focus:ring-palma-primary outline-none" value={formData.password} onChange={handleChange} />
          </div>

          {/* Fixed Button Colors */}
          <button type="submit" disabled={loading} className="w-full py-5 bg-palma-primary text-white rounded-2xl font-black uppercase text-[11px] tracking-widest shadow-xl shadow-palma-primary/20 mt-4 hover:brightness-110 transition-all active:scale-95 disabled:opacity-50">
            {loading ? t.common.loading : t.nav.register}
          </button>
          
          <button type="button" onClick={onBackToLogin} className="w-full text-[10px] font-black uppercase text-slate-400 hover:text-palma-primary">
            {t.common.back}
          </button>
        </form>
      </div>
    </div>
  );
};

export default RegisterStudent;
