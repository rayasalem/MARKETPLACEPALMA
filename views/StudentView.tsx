
import React, { useState } from 'react';
import { User, CommissionStatus } from '../types';
import { marketStore } from '../store';
import { translations } from '../translations';
import { useToast } from '../components/ToastProvider';

interface Props {
  user: User;
  onRefresh: () => void;
}

const StudentView: React.FC<Props> = ({ user, onRefresh }) => {
  const lang = document.documentElement.dir === 'ltr' ? 'en' : 'ar';
  const t = translations[lang];
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'promote' | 'earnings' | 'withdraw'>('promote');
  const products = marketStore.getProducts();
  const myCommissions = marketStore.getCommissions().filter(c => c.broker_id === user.id); 

  const handleGenLink = (pid: string) => {
    marketStore.incrementClicks(user.id);
    marketStore.setReferral(user.id);
    onRefresh();
    const link = `${window.location.origin}/?ref=${user.id}&product=${pid}`;
    navigator.clipboard.writeText(link);
    showToast(t.common.linkCopied, 'success');
  };

  const currentBalance = user.balance || 0;
  const totalEarned = myCommissions.reduce((s, c) => s + c.amount, 0);

  return (
    <div className="space-y-12 animate-in fade-in duration-500">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: t.common.unsettledYield, value: `₪${currentBalance.toFixed(2)}`, color: 'text-palma-accent' },
          { label: t.common.totalEarnings, value: `₪${totalEarned.toFixed(2)}`, color: 'text-slate-900' },
          { label: t.common.campusClicks, value: user.clicks || 0, color: 'text-slate-900' },
          { label: t.common.conversion, value: `${user.clicks ? ((myCommissions.length / user.clicks) * 100).toFixed(1) : 0}%`, color: 'text-slate-900' },
        ].map((stat, i) => (
          <div key={i} className="bg-white p-8 rounded-3xl border border-slate-100 shadow-xl shadow-slate-100">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">{stat.label}</p>
            <p className={`text-3xl font-bold ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="flex space-x-6 border-b border-slate-200">
        {['promote', 'earnings', 'withdraw'].map(tKey => (
          <button key={tKey} onClick={() => setActiveTab(tKey as any)} className={`pb-4 text-[10px] font-bold uppercase tracking-widest border-b-4 transition-all ${activeTab === tKey ? 'border-palma-primary text-palma-primary' : 'border-transparent text-slate-400'}`}>
            {tKey}
          </button>
        ))}
      </div>

      {activeTab === 'promote' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          {products.map(p => (
            <div key={p.id} className="bg-white rounded-3xl overflow-hidden border border-slate-100 group shadow-sm hover:shadow-2xl transition-all p-2">
              <div className="aspect-[4/3] relative overflow-hidden bg-slate-50 rounded-2xl">
                <img src={p.imageUrl || p.image_url} className="w-full h-full object-cover group-hover:scale-105 transition-all" />
                <div className="absolute top-4 right-4 bg-palma-primary text-white text-[9px] font-bold px-3 py-1 rounded-full uppercase">2% Commission</div>
              </div>
              <div className="p-6">
                <h4 className="font-bold text-slate-900 mb-1 truncate">{p.name}</h4>
                <p className="text-[10px] text-slate-400 font-bold uppercase mb-4">{t.common.yield}: ₪{((p.price || p.price_ils || 0) * 0.02).toFixed(2)}</p>
                <button onClick={() => handleGenLink(p.id)} className="w-full py-4 bg-palma-soft text-slate-900 rounded-xl text-[10px] font-bold uppercase hover:bg-palma-primary hover:text-white transition-all">{t.common.genLink}</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'withdraw' && (
        <div className="max-w-xl">
          <div className="bg-palma-primary text-white p-12 rounded-[2.5rem] flex flex-col md:flex-row justify-between items-center shadow-2xl">
            <div>
              <p className="text-[10px] font-bold uppercase text-palma-accent tracking-widest mb-2">{t.common.withdrawableCapital}</p>
              <h4 className="text-4xl font-bold">₪{currentBalance.toFixed(2)}</h4>
            </div>
            <button onClick={() => { if(currentBalance >= 50) { marketStore.requestWithdrawal(user.id, currentBalance); onRefresh(); showToast(t.common.reqDispatched, 'success'); } else showToast(t.common.minWithdraw, 'warning'); }} className="bg-white text-palma-primary px-10 py-5 rounded-2xl font-bold uppercase text-[10px] shadow-xl hover:brightness-110">{t.common.requestPayout}</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentView;
