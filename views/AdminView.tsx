
import React, { useState, useEffect } from 'react';
import { User, WithdrawalRequest } from '../types';
import { marketStore } from '../store';
import { translations } from '../translations';
import { logEmail } from '../services/emailService';
import { resolveLocationName } from '../services/flashlineService';
import { Check, X, Shield, Users, Banknote, LayoutDashboard, Search } from 'lucide-react';
import { useToast } from '../components/ToastProvider';

export const AdminView: React.FC = () => {
  const lang = document.documentElement.dir === 'ltr' ? 'en' : 'ar';
  const t = translations[lang];
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'users' | 'treasury'>('users');
  const [users, setUsers] = useState<User[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = () => {
    setUsers([...marketStore.getUsers()]);
    setWithdrawals([...marketStore.getWithdrawals()]);
  };

  const handleStatusChange = (userId: string, status: 'APPROVED' | 'REJECTED') => {
    const user = users.find(u => u.id === userId);
    if (user) {
      user.status = status;
      user.isApproved = status === 'APPROVED';
      marketStore.saveUser(user);
      refreshData();
      logEmail(user.email, `Account Status Update: ${status}`, `Your account has been ${status}.`);
      showToast(`${user.name} has been ${status.toLowerCase()}`, status === 'APPROVED' ? 'success' : 'info');
    }
  };

  const handleWithdrawal = (id: string, status: 'APPROVED' | 'REJECTED') => {
    marketStore.updateWithdrawalStatus(id, status);
    const w = withdrawals.find(x => x.id === id);
    if (w) {
      const u = users.find(user => user.id === w.userId);
      if (u) logEmail(u.email, `Withdrawal Update: ${status}`, `Your withdrawal request for ${w.amount} ILS has been ${status}.`);
      showToast(`Withdrawal request ${status.toLowerCase()}`, status === 'APPROVED' ? 'success' : 'info');
    }
    refreshData();
  };

  const getUserLocation = (user: User) => {
    if (user.cityId) {
      return resolveLocationName(user.cityId, 'city', lang);
    }
    return user.city || '-';
  };

  const pendingUsers = users.filter(u => u.status === 'PENDING');
  const activeUsers = users.filter(u => u.status === 'APPROVED' && u.role !== 'ADMIN');
  const pendingWithdrawals = withdrawals.filter(w => w.status === 'PENDING');

  return (
    <div className="max-w-7xl mx-auto space-y-12 animate-in fade-in duration-500">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
         <div className="flex items-center gap-4">
            <div className="p-4 bg-palma-navy rounded-3xl text-white shadow-lg shadow-palma-navy/20"><Shield className="w-8 h-8" /></div>
            <div>
              <h2 className="text-4xl font-black text-palma-navy tracking-tight">{t.common.adminConsole}</h2>
              <p className="text-sm font-medium text-palma-muted">{t.common.platformOversight}</p>
            </div>
         </div>
         <div className="flex bg-white p-2 rounded-2xl shadow-soft border border-slate-100">
            <button onClick={() => setActiveTab('users')} className={`px-8 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-3 transition-all ${activeTab === 'users' ? 'bg-palma-navy text-white shadow-lg' : 'text-palma-muted hover:bg-slate-50'}`}>
               <Users className="w-4 h-4" /> {t.common.users}
            </button>
            <button onClick={() => setActiveTab('treasury')} className={`px-8 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-3 transition-all ${activeTab === 'treasury' ? 'bg-palma-navy text-white shadow-lg' : 'text-palma-muted hover:bg-slate-50'}`}>
               <Banknote className="w-4 h-4" /> {t.common.withdrawals}
            </button>
         </div>
      </div>

      {activeTab === 'users' && (
        <div className="grid gap-8 animate-in slide-in-from-bottom-4 duration-500">
          
          {/* Pending Requests Section */}
          <div>
            <h3 className="font-black text-palma-muted uppercase tracking-[0.15em] text-xs flex items-center gap-3 mb-6">
               <span className="w-2.5 h-2.5 rounded-full bg-palma-accent animate-pulse"></span> 
               {t.admin.pendingUsers} ({pendingUsers.length})
            </h3>
            
            {pendingUsers.length === 0 ? (
              <div className="p-16 bg-white rounded-4xl border border-slate-100 text-center shadow-soft">
                <div className="w-16 h-16 bg-palma-soft rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">✨</div>
                <p className="text-palma-navy font-bold text-lg">All caught up!</p>
                <p className="text-palma-muted text-sm">No pending user requests.</p>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {pendingUsers.map(user => (
                  <div key={user.id} className="bg-white p-8 rounded-4xl shadow-soft border border-slate-100 relative overflow-hidden group hover:shadow-xl transition-all duration-300">
                    <div className="absolute top-0 right-0 w-2 h-full bg-palma-accent"></div>
                    <div className="mb-6">
                       <h4 className="font-black text-xl text-palma-navy mb-1">{user.name}</h4>
                       <span className="text-[10px] font-black uppercase bg-palma-soft text-palma-muted px-3 py-1.5 rounded-lg inline-block tracking-wider">{t.roles[user.role]}</span>
                    </div>
                    <div className="text-sm text-palma-muted space-y-2 mb-8 font-medium bg-palma-soft/50 p-4 rounded-2xl">
                      <p className="flex items-center gap-2"><span className="opacity-50">📧</span> {user.email}</p>
                      <p className="flex items-center gap-2"><span className="opacity-50">📱</span> {user.phone}</p>
                      <p className="flex items-center gap-2"><span className="opacity-50">📍</span> {getUserLocation(user)}</p>
                      {user.companyName && <p className="flex items-center gap-2"><span className="opacity-50">🏢</span> {user.companyName}</p>}
                      {user.university && <p className="flex items-center gap-2"><span className="opacity-50">🎓</span> {user.university}</p>}
                    </div>
                    <div className="flex gap-3">
                      <button onClick={() => handleStatusChange(user.id, 'APPROVED')} className="flex-1 bg-palma-primary text-white py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:brightness-110 transition flex justify-center items-center gap-2 shadow-lg shadow-palma-primary/20">
                        <Check className="w-4 h-4" /> {t.admin.approve}
                      </button>
                      <button onClick={() => handleStatusChange(user.id, 'REJECTED')} className="flex-1 bg-red-50 text-red-600 py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-red-100 transition flex justify-center items-center gap-2">
                        <X className="w-4 h-4" /> {t.admin.reject}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Active Users Table */}
          <div className="pt-8 border-t border-slate-100">
            <div className="flex justify-between items-center mb-8">
              <h3 className="font-black text-palma-muted uppercase tracking-[0.15em] text-xs flex items-center gap-3">
                 <span className="w-2.5 h-2.5 rounded-full bg-palma-primary"></span> {t.common.activeUsersDB}
              </h3>
              <div className="relative">
                 <Search className="w-4 h-4 text-palma-muted absolute left-3 top-1/2 -translate-y-1/2" />
                 <input type="text" placeholder={t.common.searchUsers} className="pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:border-palma-primary w-64" />
              </div>
            </div>
            
            <div className="bg-white rounded-4xl shadow-soft border border-slate-100 overflow-hidden">
              <table className="min-w-full">
                <thead className="bg-palma-soft border-b border-slate-100">
                  <tr>
                    <th className="px-8 py-5 text-right text-[10px] font-black text-palma-muted uppercase tracking-widest">User</th>
                    <th className="px-8 py-5 text-right text-[10px] font-black text-palma-muted uppercase tracking-widest">Role</th>
                    <th className="px-8 py-5 text-right text-[10px] font-black text-palma-muted uppercase tracking-widest">Location</th>
                    <th className="px-8 py-5 text-right text-[10px] font-black text-palma-muted uppercase tracking-widest">Status</th>
                    <th className="px-8 py-5 text-right text-[10px] font-black text-palma-muted uppercase tracking-widest">Joined</th>
                    <th className="px-8 py-5 text-right text-[10px] font-black text-palma-muted uppercase tracking-widest">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {activeUsers.map(user => (
                    <tr key={user.id} className="hover:bg-slate-50 transition group">
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-3">
                           <div className="w-10 h-10 rounded-full bg-palma-navy text-white flex items-center justify-center text-sm font-black shadow-md">
                              {user.name.charAt(0)}
                           </div>
                           <div>
                              <div className="text-sm font-bold text-palma-navy">{user.name}</div>
                              <div className="text-xs text-palma-muted">{user.email}</div>
                           </div>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <span className="bg-palma-soft px-3 py-1 rounded-lg text-xs font-bold text-palma-navy border border-slate-100">
                          {t.roles[user.role]}
                        </span>
                      </td>
                      <td className="px-8 py-5 text-sm text-palma-muted font-medium">
                        {getUserLocation(user)}
                      </td>
                      <td className="px-8 py-5">
                        <span className={`px-3 py-1 inline-flex text-[10px] font-black uppercase rounded-lg tracking-wider ${user.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-red-50 text-red-600 border border-red-100'}`}>
                          {user.status}
                        </span>
                      </td>
                      <td className="px-8 py-5 text-sm text-palma-muted font-medium">
                        {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="px-8 py-5">
                         <button className="text-xs font-bold text-palma-muted hover:text-palma-navy underline">{t.common.edit}</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'treasury' && (
        <div className="animate-in slide-in-from-bottom-4 duration-500">
            <h3 className="font-black text-palma-muted uppercase tracking-[0.15em] text-xs flex items-center gap-3 mb-8">
               <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span> {t.common.pendingWithdrawals} ({pendingWithdrawals.length})
            </h3>

            {pendingWithdrawals.length === 0 ? (
               <div className="p-16 bg-white rounded-4xl border border-slate-100 text-center shadow-soft">
                  <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4 text-blue-500">
                    <Banknote className="w-8 h-8" />
                  </div>
                  <p className="text-palma-navy font-bold text-lg">{t.common.treasuryClear}</p>
                  <p className="text-palma-muted text-sm">{t.common.noPendingWithdrawals}</p>
               </div>
            ) : (
               <div className="bg-white rounded-4xl shadow-soft border border-slate-100 overflow-hidden">
                  <table className="min-w-full">
                     <thead className="bg-palma-soft border-b border-slate-100">
                        <tr>
                           <th className="px-8 py-5 text-right text-[10px] font-black text-palma-muted uppercase tracking-widest">{t.common.requestID}</th>
                           <th className="px-8 py-5 text-right text-[10px] font-black text-palma-muted uppercase tracking-widest">{t.common.users}</th>
                           <th className="px-8 py-5 text-right text-[10px] font-black text-palma-muted uppercase tracking-widest">{t.common.amount}</th>
                           <th className="px-8 py-5 text-right text-[10px] font-black text-palma-muted uppercase tracking-widest">{t.common.joined}</th>
                           <th className="px-8 py-5 text-right text-[10px] font-black text-palma-muted uppercase tracking-widest">{t.common.actions}</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-100">
                        {pendingWithdrawals.map(w => {
                           const reqUser = users.find(u => u.id === w.userId);
                           return (
                              <tr key={w.id} className="hover:bg-slate-50 transition group">
                                 <td className="px-8 py-5 text-sm font-mono text-palma-muted font-bold">{w.id.split('-')[0]}...</td>
                                 <td className="px-8 py-5">
                                    <div className="text-sm font-bold text-palma-navy">{reqUser?.name || w.userId}</div>
                                    <div className="text-[10px] text-palma-muted uppercase tracking-wider">{reqUser ? t.roles[reqUser.role] : 'Unknown'}</div>
                                 </td>
                                 <td className="px-8 py-5 text-lg font-black text-palma-primary">{w.amount} ₪</td>
                                 <td className="px-8 py-5 text-sm text-palma-muted font-medium">{new Date(w.date).toLocaleDateString()}</td>
                                 <td className="px-8 py-5 flex gap-3">
                                    <button onClick={() => handleWithdrawal(w.id, 'APPROVED')} className="bg-palma-primary text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest hover:brightness-110 transition shadow-md shadow-palma-primary/20">{t.common.approve}</button>
                                    <button onClick={() => handleWithdrawal(w.id, 'REJECTED')} className="bg-red-50 text-red-600 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-red-100 transition">{t.common.reject}</button>
                                 </td>
                              </tr>
                           )
                        })}
                     </tbody>
                  </table>
               </div>
            )}
        </div>
      )}
    </div>
  );
};
