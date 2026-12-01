import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import confetti from 'canvas-confetti';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { usePageGreeting } from '../hooks/usePageGreeting';
import HoloTiltCard from '../components/Common/HoloTiltCard';
import { 
  Wallet, 
  Plus, 
  Trash2, 
  Edit2, 
  Loader2, 
  ChevronLeft, 
  TrendingUp,
  CreditCard,
  X,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRightLeft,
  Banknote,
  Landmark,
  Smartphone,
  SmartphoneNfc,
  ArrowRight,
  Clipboard,
  Check,
  History as HistoryIcon,
  ArrowDownLeft,
  ArrowUpRight as ArrowUpRightIcon,
  Clock,
  ArrowDown,
  Share2,
  CheckCircle,
  ArrowRightCircle,
  Lock
} from 'lucide-react';
import { Link } from 'react-router-dom';
import SavingsBiometricLock from '../components/Savings/SavingsBiometricLock';


export default function Savings() {
  usePageGreeting("Welcome to savings.");
  const { user } = useAuth();
  const [isVaultUnlocked, setIsVaultUnlocked] = useState(() => {
    return localStorage.getItem('savings_vault_keep_unlocked') === 'true' || sessionStorage.getItem('savings_vault_unlocked') === 'true';
  });
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [isPrivate, setIsPrivate] = useState(false);
  
  // Transfer state
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [fromAccount, setFromAccount] = useState('');
  const [toAccount, setToAccount] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [isTransferring, setIsTransferring] = useState(false);
  const [transferStatus, setTransferStatus] = useState('idle'); // 'idle' | 'processing' | 'success'
  const [transferStep, setTransferStep] = useState(0); // 0-4
  const [currentOp, setCurrentOp] = useState('transfer'); // 'transfer' | 'update'
  const [receiptData, setReceiptData] = useState(null);

  // Activity Feed state
  const [selectedAccountId, setSelectedAccountId] = useState(null);
  const [accountActivity, setAccountActivity] = useState([]);
  const [loadingActivity, setLoadingActivity] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  
  // Form state
  const [bankName, setBankName] = useState('');
  const [balance, setBalance] = useState('');

  // Prevent body scroll when any modal/drawer is open
  useEffect(() => {
    if (showModal || showTransferModal || selectedAccountId || transferStatus !== 'idle') {
      document.body.style.overflow = 'hidden';
      document.body.style.touchAction = 'none';
    } else {
      document.body.style.overflow = 'unset';
      document.body.style.touchAction = 'unset';
    }
    return () => { 
      document.body.style.overflow = 'unset'; 
      document.body.style.touchAction = 'unset';
    };
  }, [showModal, showTransferModal, selectedAccountId, transferStatus]);
  const [accountType, setAccountType] = useState('bank');

  useEffect(() => {
    if (user) {
      fetchSavings();
    }
  }, [user]);

  const fetchSavings = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('user_savings')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setAccounts(data || []);
    } catch (err) {
      console.error('Error fetching savings:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!bankName || !balance) return;

    setIsSubmitting(true);
    setCurrentOp('update');
    setTransferStatus('processing');
    setTransferStep(1); // Step 1: Initializing

    try {
      await new Promise(r => setTimeout(r, 100));
      setTransferStep(2); // Step 2: Validating
      
      if (editingId) {
        // Update
        const { error } = await supabase
          .from('user_savings')
          .update({ 
            bank_name: bankName, 
            balance: parseFloat(balance),
            type: accountType 
          })
          .eq('id', editingId);
        if (error) throw error;
      } else {
        // Create
        const { error } = await supabase
          .from('user_savings')
          .insert([{ 
            user_id: user.id, 
            bank_name: bankName, 
            balance: parseFloat(balance),
            type: accountType
          }]);
        if (error) throw error;
      }

      await new Promise(r => setTimeout(r, 200));
      setTransferStep(3); // Step 3: Success
      await new Promise(r => setTimeout(r, 200));

      setTransferStatus('success');
      
      confetti({
        particleCount: 150,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6']
      });
      
      // Auto-close after success animation
      setTimeout(() => {
        setTransferStatus('idle');
        fetchSavings();

        setBankName('');
        setBalance('');
        setAccountType('bank');
        setEditingId(null);
        setShowModal(false);
      }, 1500);
      // We don't show receipt for manual updates, just close and reset
      setTransferStatus('idle');
      setTransferStep(0);
    } catch (err) {
      console.error('Error saving account:', err);
      setTransferStatus('idle');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTransfer = async (e) => {
    if (e) e.preventDefault();
    if (isTransferring || !fromAccount || !toAccount || !transferAmount || fromAccount === toAccount) return;
    
    setIsTransferring(true);
    setCurrentOp('transfer');
    setTransferStatus('processing');
    setTransferStep(1); // Step 1: Initiating
    const amount = parseFloat(transferAmount);
    const source = accounts.find(a => a.id === fromAccount);
    const dest = accounts.find(a => a.id === toAccount);

    if (source.balance < amount) {
      alert('Insufficient balance in source account!');
      setIsTransferring(false);
      setTransferStatus('idle');
      return;
    }

    setTransferStatus('processing');
    setTransferStep(1); // Step 1: Initiating

    try {
      // 📝 Generate Metadata early
      const txnId = `TRF-${Math.random().toString(36).substring(2, 11).toUpperCase()}`;
      const now = new Date();
      const timestamp = now.toISOString();
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

      await new Promise(r => setTimeout(r, 100));
      setTransferStep(2); // Step 2: Debiting

      // Perform updates in DB
      const { error: error1 } = await supabase
        .from('user_savings')
        .update({ balance: source.balance - amount })
        .eq('id', fromAccount);

      if (error1) throw error1;

      await new Promise(r => setTimeout(r, 100));
      setTransferStep(3); // Step 3: Transferring

      const { error: error2 } = await supabase
        .from('user_savings')
        .update({ balance: dest.balance + amount })
        .eq('id', toAccount);

      if (error2) throw error2;

      // Log transactions
      await supabase.from('expenses').insert([
        {
          user_id: user.id,
          name: `Transfer to ${dest.bank_name}`,
          amount: amount,
          category: 'Transfer',
          date: timestamp,
          transaction_id: txnId,
          payment_mode: 'Cash',
          savings_account_id: fromAccount
        },
        {
          user_id: user.id,
          name: `Transfer from ${source.bank_name}`,
          amount: amount,
          category: 'Transfer',
          date: timestamp,
          transaction_id: txnId,
          payment_mode: 'Cash',
          savings_account_id: toAccount
        }
      ]);

      await new Promise(r => setTimeout(r, 100));
      setTransferStep(4); // Step 4: Finalizing
      await new Promise(r => setTimeout(r, 100));

      setReceiptData({
        from: source.bank_name,
        fromType: source.type,
        to: dest.bank_name,
        toType: dest.type,
        amount,
        txnId,
        date: now.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }),
        time: timeStr
      });

      setTransferStatus('success');
      setShowTransferModal(false);
      fetchSavings();
    } catch (err) {
      console.error('Transfer Error:', err);
      setTransferStatus('idle');
      alert('Transfer failed. Please try again.');
    } finally {
      setIsTransferring(false);
    }
  };

  const fetchActivity = async (accountId) => {
    try {
      setLoadingActivity(true);
      setSelectedAccountId(accountId);
      const { data, error } = await supabase
        .from('expenses')
        .select('*')
        .eq('savings_account_id', accountId)
        .order('date', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      setAccountActivity(data || []);
    } catch (err) {
      console.error('Error fetching activity:', err);
    } finally {
      setLoadingActivity(false);
    }
  };

  const handleViewReceipt = (txn) => {
    const currentAccount = accounts.find(a => a.id === selectedAccountId)?.bank_name || 'Account';
    let from = currentAccount;
    let to = txn.name;

    // Smart label parsing for professional receipts
    if (txn.name.startsWith('Transfer to ')) {
      to = txn.name.replace('Transfer to ', '');
    } else if (txn.name.startsWith('Transfer from ')) {
      from = txn.name.replace('Transfer from ', '');
      to = currentAccount;
    }

    const txnDate = new Date(txn.date);
    // Use created_at for time to avoid the "05:30 AM" issue caused by date-only database columns
    const realTimeSource = txn.created_at ? new Date(txn.created_at) : txnDate;
    const timeStr = realTimeSource.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
    
    setReceiptData({
      from,
      to,
      amount: Number(txn.amount),
      txnId: txn.transaction_id || 'N/A',
      date: txnDate.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }),
      time: timeStr
    });
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(text);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to remove this account?')) return;

    try {
      const { error } = await supabase
        .from('user_savings')
        .delete()
        .eq('id', id);
      if (error) throw error;
      setAccounts(accounts.filter(a => a.id !== id));
    } catch (err) {
      console.error('Error deleting account:', err);
    }
  };

  const openEdit = (account) => {
    setBankName(account.bank_name);
    setBalance(account.balance);
    setAccountType(account.type || 'bank');
    setEditingId(account.id);
    setShowModal(true);
  };

  if (!isVaultUnlocked) {
    return <SavingsBiometricLock onUnlock={() => setIsVaultUnlocked(true)} />;
  }

  const totalSavings = accounts.reduce((sum, acc) => sum + Number(acc.balance || 0), 0);

  if (loading && accounts.length === 0) {
    return (
      <div className="max-w-4xl mx-auto space-y-8 pb-32 animate-in fade-in">
        {/* Header Skeleton */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="h-10 w-10 rounded-full bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="space-y-2">
              <div className="h-6 w-32 bg-slate-200 dark:bg-slate-800 rounded-lg animate-pulse" />
              <div className="h-4 w-48 bg-slate-200 dark:bg-slate-800 rounded-lg animate-pulse" />
            </div>
          </div>
        </div>

        {/* Big Summary Card Skeleton */}
        <div className="h-48 rounded-3xl bg-slate-200 dark:bg-slate-800 animate-pulse border border-slate-100 dark:border-slate-800" />

        {/* List Items Skeleton */}
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-3xl bg-slate-200 dark:bg-slate-800 animate-pulse border border-slate-100 dark:border-slate-800" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-32 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/more" className="p-2.5 liquid-glass-pill rounded-full transition-transform hover:scale-105">
            <ChevronLeft className="h-5 w-5 text-slate-600 dark:text-slate-300" />
          </Link>
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-teal-500/20 text-teal-600 dark:text-teal-300 border border-teal-400/30">Bank Vaults</span>
            </div>
            <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Your Savings</h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Track your balance manually across banks.</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              sessionStorage.removeItem('savings_vault_unlocked');
              localStorage.removeItem('savings_vault_keep_unlocked');
              setIsVaultUnlocked(false);
            }}
            className="p-2.5 liquid-glass-pill text-slate-600 dark:text-slate-300 hover:text-rose-500 rounded-2xl transition-all cursor-pointer"
            title="Lock Savings Vault"
          >
            <Lock className="h-5 w-5 text-emerald-500" />
          </button>
          <button 
            onClick={() => setShowTransferModal(true)}
            className="p-2.5 liquid-glass-pill text-slate-600 dark:text-slate-300 hover:text-teal-500 rounded-2xl transition-all cursor-pointer"
            title="Transfer Money"
          >
            <ArrowRightLeft className="h-5 w-5" />
          </button>
          <button 
            onClick={() => setIsPrivate(!isPrivate)}
            className="p-2.5 liquid-glass-pill rounded-2xl transition-colors text-slate-500 dark:text-slate-300 cursor-pointer"
            title={isPrivate ? "Show Balances" : "Hide Balances"}
          >
            {isPrivate ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
          </button>
          <button 
            onClick={() => {
              setEditingId(null);
              setBankName('');
              setBalance('');
              setShowModal(true);
            }}
            className="h-10 w-10 bg-teal-500/85 hover:bg-teal-500 text-white rounded-2xl border border-teal-400/40 flex items-center justify-center shadow-lg shadow-teal-500/25 transition-transform active:scale-95 cursor-pointer"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Summary Card */}
      <div className="glass-glare relative overflow-hidden rounded-[2.5rem] bg-linear-to-br from-teal-500/30 via-emerald-700/25 to-slate-900/50 backdrop-blur-3xl p-8 text-slate-900 dark:text-white border border-white/60 dark:border-white/20 shadow-[0_20px_50px_rgba(20,184,166,0.2),inset_0_1.5px_1.5px_rgba(255,255,255,0.4)]">
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <div className="h-1.5 w-6 bg-emerald-400 rounded-full shadow-[0_0_8px_#10b981]" />
            <p className="text-teal-800 dark:text-teal-200 text-[10px] font-black uppercase tracking-[0.25em]">Combined Savings Portfolio</p>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-5xl font-black font-sf-mono tracking-tighter">
              {isPrivate ? '••••••••' : `₹${totalSavings.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`}
              <span className="text-xl opacity-60 ml-1">.{(totalSavings % 1).toFixed(2).split('.')[1]}</span>
            </span>
          </div>

          {/* Liquid Wealth Distribution Bar */}
          {!isPrivate && totalSavings > 0 && accounts.length > 0 && (
            <div className="mt-10 space-y-3">
              <div className="flex items-center justify-between text-[10px] font-black text-teal-50 uppercase tracking-widest opacity-80">
                <span>Wealth Distribution</span>
                <span className="bg-white/20 px-2 py-0.5 rounded-lg">{accounts.length} Sources</span>
              </div>
              <div className="h-4 w-full bg-black/20 rounded-2xl flex overflow-hidden backdrop-blur-sm p-1 relative">
                {accounts.map((acc, i) => {
                  const width = (acc.balance / totalSavings) * 100;
                  if (width < 1) return null;
                  const colors = ['bg-white', 'bg-teal-300', 'bg-emerald-300', 'bg-white/40', 'bg-teal-100'];
                  return (
                    <div 
                      key={acc.id}
                      style={{ width: `${width}%` }}
                      className={`${colors[i % colors.length]} h-full first:rounded-l-xl last:rounded-r-xl transition-all duration-700 hover:brightness-110 relative group overflow-hidden`}
                    >
                       {/* Liquid Animation Layer */}
                       <div className="absolute inset-0 bg-linear-to-r from-transparent via-white/30 to-transparent -translate-x-full animate-liquid-flow pointer-events-none" />
                       
                       <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[9px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none font-bold z-20">
                         {acc.bank_name}: {width.toFixed(0)}%
                       </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Decorative elements */}
        <div className="absolute -right-12 -top-12 h-64 w-64 rounded-full bg-emerald-400 blur-[80px] opacity-30 pointer-events-none" />
        <div className="absolute -left-16 -bottom-16 h-48 w-48 rounded-full bg-teal-400 blur-[60px] opacity-20 pointer-events-none" />
        <div className="absolute top-0 right-0 p-8">
           <Landmark className="h-16 w-16 text-white/10" />
        </div>
      </div>

      {/* Accounts List */}
      <div className="space-y-4">
        {accounts.length === 0 ? (
          <div className="card glass-glare text-center py-20 rounded-[2.5rem] border-2 border-dashed border-white/50 dark:border-white/15">
            <Wallet className="h-12 w-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500 dark:text-slate-300 font-bold">No bank accounts added yet.</p>
            <button 
              onClick={() => setShowModal(true)}
              className="mt-4 text-teal-600 dark:text-teal-400 font-bold hover:underline uppercase text-xs tracking-widest cursor-pointer"
            >
              Add your first account
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 perspective-1000">
            {accounts.map((acc, idx) => {
              // Premium Card Gradients
              const cardStyles = [
                'from-slate-900 to-slate-800 text-white', // Onyx
                'from-teal-600 to-emerald-700 text-white', // Emerald
                'from-indigo-700 to-blue-800 text-white', // Sapphire
                'from-purple-700 to-fuchsia-800 text-white', // Amethyst
              ];
              const style = cardStyles[idx % cardStyles.length];

              return (
                <HoloTiltCard
                  key={acc.id}
                  maxTilt={7}
                  spotlightSize={340}
                  spotlightColor="rgba(255, 255, 255, 0.22)"
                  onClick={() => fetchActivity(acc.id)}
                  className={`glass-glare relative h-64 w-full overflow-hidden rounded-[2.5rem] p-8 shadow-xl hover:shadow-[0_30px_60px_-15px_rgba(0,0,0,0.5)] cursor-pointer active:scale-[0.98] group bg-linear-to-br ${style} border border-white/20`}
                >
                  {/* Glassmorphic Patterns */}
                  <div className="absolute -right-10 -bottom-10 h-32 w-32 rounded-full bg-white/5 blur-2xl group-hover:scale-150 transition-transform duration-700" />
                  <div className="absolute top-0 right-0 p-6 flex flex-col items-end gap-1">
                    <div className="h-8 w-12 bg-linear-to-br from-yellow-300 to-yellow-600 rounded-md shadow-sm border border-yellow-200/50 relative overflow-hidden">
                       <div className="absolute inset-0 flex items-center justify-center opacity-30">
                          <div className="w-full h-px bg-black rotate-45" />
                          <div className="w-full h-px bg-black -rotate-45" />
                       </div>
                    </div>
                    <p className="text-[8px] font-black uppercase tracking-[0.3em] opacity-40">Digital Wallet v2.0</p>
                  </div>

                  <div className="h-full flex flex-col justify-between relative z-10">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Landmark className="h-4 w-4 opacity-60" />
                        <span className="text-[10px] font-black uppercase tracking-widest opacity-60">{acc.type || 'Bank Account'}</span>
                      </div>
                      <h3 className="text-xl font-black tracking-tight">{acc.bank_name}</h3>
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-end justify-between">
                         <div>
                            <p className="text-[9px] font-black uppercase tracking-widest opacity-60 mb-1">Current Balance</p>
                            <p className="text-3xl font-black font-mono tracking-tighter">
                              {isPrivate ? '••••••' : `₹${Number(acc.balance).toLocaleString('en-IN')}`}
                            </p>
                         </div>
                         <div className="h-10 w-10 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 group-hover:bg-white/20 transition-colors">
                           <ArrowRight className="h-5 w-5" />
                         </div>
                      </div>

                      <div className="flex items-center justify-between pt-4 border-t border-white/10">
                         <div className="flex gap-4">
                            <button 
                              onClick={(e) => { e.stopPropagation(); openEdit(acc); }}
                              className="text-[10px] font-black uppercase tracking-widest hover:text-teal-300 transition-colors"
                            >
                              Edit
                            </button>
                            <button 
                              onClick={(e) => { e.stopPropagation(); handleDelete(acc.id); }}
                              className="text-[10px] font-black uppercase tracking-widest hover:text-red-400 transition-colors"
                            >
                              Remove
                            </button>
                         </div>
                         <p className="text-[10px] font-medium opacity-40">•••• 9842</p>
                      </div>
                    </div>
                  </div>
                </HoloTiltCard>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xl animate-in fade-in duration-200" style={{ position: 'fixed' }}>
          <div className="bg-white/90 dark:bg-slate-950/85 backdrop-blur-3xl w-full max-w-md rounded-[2.5rem] border border-white/60 dark:border-white/20 shadow-[0_30px_80px_rgba(0,0,0,0.7),inset_0_1.5px_2px_rgba(255,255,255,0.4)] overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-black/5 dark:border-white/10 flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                {editingId ? 'Update Bank Account' : 'Add Bank Account'}
              </h3>
              <button 
                onClick={() => setShowModal(false)}
                className="p-2 liquid-glass-pill rounded-full transition-all cursor-pointer"
              >
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Bank Name</label>
                <input
                  type="text"
                  placeholder="e.g. HDFC Savings, Cash Wallet"
                  className="input-field"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Account Type</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'bank', label: 'Bank', icon: Landmark },
                    { id: 'cash', label: 'Cash', icon: Banknote },
                    { id: 'upi', label: 'UPI/App', icon: SmartphoneNfc },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setAccountType(t.id)}
                      className={`flex flex-col items-center gap-2 p-3 rounded-2xl border transition-all ${
                        accountType === t.id 
                          ? 'bg-teal-50 border-teal-200 text-teal-600 dark:bg-teal-900/30 dark:border-teal-800 dark:text-teal-400' 
                          : 'bg-white border-slate-100 text-slate-500 dark:bg-slate-950 dark:border-slate-800'
                      }`}
                    >
                      <t.icon className="h-5 w-5" />
                      <span className="text-[10px] font-bold uppercase tracking-wider">{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Current Balance (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  className="input-field"
                  value={balance}
                  onChange={(e) => setBalance(e.target.value)}
                  required
                />
              </div>
              
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-primary w-full h-12 flex items-center justify-center gap-2 mt-4"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      <Plus className="h-5 w-5" />
                      {editingId ? 'Update Account' : 'Save Account'}
                    </>
                  )}
                </button>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Transfer Modal */}
      {showTransferModal && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xl animate-in fade-in duration-200" style={{ position: 'fixed' }}>
          <div className="bg-white/90 dark:bg-slate-950/85 backdrop-blur-3xl w-full max-w-md rounded-[2.5rem] border border-white/60 dark:border-white/20 shadow-[0_30px_80px_rgba(0,0,0,0.7),inset_0_1.5px_2px_rgba(255,255,255,0.4)] overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-black/5 dark:border-white/10 flex justify-between items-center bg-white/40 dark:bg-white/4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-teal-500/15 border border-teal-400/30 flex items-center justify-center text-teal-600 dark:text-teal-400">
                  <ArrowRightLeft className="h-5 w-5" />
                </div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">Transfer Funds</h3>
              </div>
              <button 
                onClick={() => setShowTransferModal(false)}
                className="p-2 liquid-glass-pill rounded-full transition-all cursor-pointer"
              >
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            
            <form onSubmit={handleTransfer} className="p-8 space-y-8">
              {/* Vertical Transfer Flow */}
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] ml-1">Source Account</label>
                  <select 
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 text-sm font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-teal-500 transition-all outline-none appearance-none"
                    value={fromAccount}
                    onChange={(e) => setFromAccount(e.target.value)}
                    required
                  >
                    <option value="">Select source...</option>
                    {accounts.map(a => <option key={a.id} value={a.id}>{a.bank_name} (₹{a.balance.toLocaleString()})</option>)}
                  </select>
                </div>

                <div className="flex justify-center -my-2 relative z-10">
                  <div className="h-10 w-10 rounded-full bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 flex items-center justify-center shadow-md">
                    <ArrowRightLeft className="h-4 w-4 text-teal-600 rotate-90" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] ml-1">Destination Account</label>
                  <select 
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 text-sm font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-teal-500 transition-all outline-none appearance-none"
                    value={toAccount}
                    onChange={(e) => setToAccount(e.target.value)}
                    required
                  >
                    <option value="">Select destination...</option>
                    {accounts.map(a => <option key={a.id} value={a.id}>{a.bank_name}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex justify-between items-center ml-1">
                  <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em]">Amount to Move</label>
                  {fromAccount && (
                    <span className="text-[10px] font-bold text-teal-600 dark:text-teal-400">
                      Max: ₹{accounts.find(a => a.id === fromAccount)?.balance.toLocaleString()}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <span className="absolute left-6 top-1/2 -translate-y-1/2 text-2xl font-bold text-slate-300">₹</span>
                  <input
                    type="number"
                    placeholder="0.00"
                    className="w-full h-16 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-2xl pl-12 pr-6 text-2xl font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-teal-500 transition-all outline-none shadow-inner"
                    value={transferAmount}
                    onChange={(e) => setTransferAmount(e.target.value)}
                    required
                  />
                </div>
              </div>
              
              <button
                type="submit"
                disabled={isTransferring || !fromAccount || !toAccount || fromAccount === toAccount}
                className="w-full h-16 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-100 dark:disabled:bg-slate-800 text-white rounded-2xl flex items-center justify-center gap-3 text-lg font-bold shadow-xl shadow-teal-500/20 transition-all hover:-translate-y-1 active:scale-[0.98] disabled:transform-none"
              >
                {isTransferring ? (
                  <Loader2 className="h-6 w-6 animate-spin" />
                ) : (
                  <>
                    <ShieldCheck className="h-6 w-6" />
                    Confirm Transfer
                  </>
                )}
              </button>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Transaction History Modal */}
      {selectedAccountId && createPortal(
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300 touch-none" style={{ position: 'fixed' }}>
          <div 
            className="absolute inset-0 cursor-pointer"
            onClick={() => setSelectedAccountId(null)}
          />
          <div 
            className="bg-slate-950/80 dark:bg-slate-950/90 w-full max-w-2xl rounded-t-[3.5rem] shadow-2xl flex flex-col relative z-20 animate-in slide-in-from-bottom duration-500 h-[85vh] sm:h-auto sm:max-h-[85vh] touch-auto border-t border-white/10 backdrop-blur-3xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="py-4 flex justify-center sticky top-0 bg-transparent z-10">
              <div className="w-16 h-1.5 bg-white/20 rounded-full" />
            </div>
            
            <div className="px-10 pb-6 border-b border-white/5 flex justify-between items-start">
              <div className="flex items-center gap-5">
                <div className="h-16 w-16 rounded-3xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <HistoryIcon className="h-8 w-8" />
                </div>
                <div>
                  <h3 className="text-3xl font-black text-white tracking-tighter italic">Recent Activity</h3>
                  <p className="text-emerald-400/60 text-xs font-bold uppercase tracking-widest">
                    {accounts.find(a => a.id === selectedAccountId)?.bank_name}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedAccountId(null)}
                className="h-12 w-12 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full flex items-center justify-center text-white/60 hover:text-white transition-all"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 pt-2 space-y-4">
              {loadingActivity ? (
                <div className="space-y-3">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="h-24 bg-slate-100 dark:bg-slate-800 rounded-3xl animate-pulse border border-slate-50 dark:border-slate-800/50" />
                  ))}
                </div>
              ) : accountActivity.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  <p>No recent activity for this account.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {accountActivity.map((txn) => {
                    const isTransfer = txn.category === 'Transfer';
                    const isIncome = isTransfer && txn.name.toLowerCase().includes('from');
                    
                    return (
                    <div
                      key={txn.id}
                      onClick={() => handleViewReceipt(txn)}
                      className={`p-5 bg-slate-50 dark:bg-slate-800/50 rounded-3xl border border-slate-100 dark:border-slate-800 transition-all duration-500 group cursor-pointer active:scale-[0.98] ${
                        txn.category === 'Food & Dining' ? 'hover:shadow-[0_0_30px_-10px_rgba(249,115,22,0.3)] hover:border-orange-500/30' :
                        txn.category === 'Shopping' ? 'hover:shadow-[0_0_30px_-10px_rgba(168,85,247,0.3)] hover:border-purple-500/30' :
                        txn.category === 'Bills & Utilities' ? 'hover:shadow-[0_0_30px_-10px_rgba(234,179,8,0.3)] hover:border-amber-500/30' :
                        txn.category === 'Transport' ? 'hover:shadow-[0_0_30px_-10px_rgba(59,130,246,0.3)] hover:border-blue-500/30' :
                        'hover:shadow-[0_0_30px_-10px_rgba(16,185,129,0.3)] hover:border-emerald-500/30'
                      }`}
                    >
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex items-center gap-3">
                            <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${
                              isIncome ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400' : 
                              'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-400'
                            }`}>
                              {isIncome ? <ArrowDownLeft className="h-5 w-5" /> : <ArrowUpRightIcon className="h-5 w-5" />}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900 dark:text-white capitalize leading-tight">{txn.name}</p>
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                                {new Date(txn.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} • {(txn.created_at ? new Date(txn.created_at) : new Date(txn.date)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })} • {txn.category}
                              </p>
                              <div className="mt-2 flex items-center gap-1.5 text-[10px] font-black text-teal-600 dark:text-teal-400 uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">
                                <Eye className="h-3 w-3" />
                                View Receipt
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className={`text-lg font-bold ${isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
                              {isIncome ? '+' : '-'}₹{Number(txn.amount).toLocaleString()}
                            </p>
                            <p className={`text-[10px] font-bold uppercase tracking-widest mt-0.5 ${isIncome ? 'text-emerald-600/70' : 'text-red-500/70'}`}>
                              {isIncome ? 'Credited' : 'Debited'}
                            </p>
                          </div>
                        </div>
                        
                        {/* Transaction ID Section - Professional Monospace */}
                        {txn.transaction_id && (
                          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                            <div className="space-y-1">
                              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-0.5">Transaction ID</p>
                              <code className="text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-950 px-3 py-1.5 rounded-lg flex items-center gap-2">
                                {txn.transaction_id}
                                <button 
                                  onClick={() => copyToClipboard(txn.transaction_id)}
                                  className="ml-2 p-1 hover:text-teal-600 transition-colors"
                                  title="Copy ID"
                                >
                                  {copiedId === txn.transaction_id ? <Check className="h-3 w-3 text-emerald-500" /> : <Clipboard className="h-3 w-3 opacity-40 group-hover:opacity-100" />}
                                </button>
                              </code>
                            </div>
                            <div className="text-[10px] font-bold text-teal-600 bg-teal-50 dark:bg-teal-900/30 px-3 py-1.5 rounded-full uppercase tracking-widest animate-verified-pulse shadow-[0_0_10px_rgba(16,185,129,0.2)]">
                              Verified
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            
            <div className="p-8 pt-0">
              <button 
                onClick={() => setSelectedAccountId(null)}
                className="w-full h-16 bg-white/5 hover:bg-white/10 text-emerald-400 rounded-2xl font-black uppercase tracking-[0.3em] text-xs border border-emerald-500/30 hover:border-emerald-500 transition-all shadow-[0_0_20px_rgba(16,185,129,0.1)] hover:shadow-[0_0_30px_rgba(16,185,129,0.2)]"
              >
                Close Activity Feed
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 🎭 Transfer Animation Overlay */}
      {(transferStatus !== 'idle') && createPortal(
        <div className="fixed inset-0 z-100 flex items-center justify-center bg-slate-900/90 backdrop-blur-md animate-in fade-in duration-500" style={{ position: 'fixed' }}>
          <div className="text-center space-y-8 max-w-xs w-full px-6">
            <div className="flex justify-between items-center relative py-12">
              {/* Source Icon */}
              <div className="relative z-10 h-20 w-20 rounded-3xl bg-white/10 border border-white/20 flex items-center justify-center shadow-2xl backdrop-blur-sm animate-pulse">
                <div className="absolute inset-0 rounded-3xl bg-teal-500/20 animate-ping" />
                <Landmark className="h-10 w-10 text-teal-400" />
              </div>

              {/* Digital Bridge Animation */}
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full px-12 overflow-hidden">
                <div className="h-1 w-full bg-white/5 rounded-full relative">
                  <div className="absolute top-0 h-full w-12 bg-linear-to-r from-transparent via-teal-400 to-transparent animate-money-flow" />
                  <div className="absolute top-0 h-full w-12 bg-linear-to-r from-transparent via-teal-400 to-transparent animate-money-flow [animation-delay:0.5s]" />
                </div>
              </div>

              {/* Destination Icon */}
              <div className="relative z-10 h-20 w-20 rounded-3xl bg-white/10 border border-white/20 flex items-center justify-center shadow-2xl backdrop-blur-sm">
                <Banknote className="h-10 w-10 text-white" />
              </div>
            </div>

            <div className="space-y-4 text-left bg-white/5 backdrop-blur-md rounded-3xl p-6 border border-white/10">
              <div className="flex items-center gap-3">
                <div className={`h-6 w-6 shrink-0 aspect-square rounded-full flex items-center justify-center transition-all duration-500 ${transferStep >= 2 ? 'bg-teal-500 shadow-lg shadow-teal-500/20' : 'bg-white/10'}`}>
                  {transferStep >= 2 ? (
                    <CheckCircle className="h-4 w-4 text-white animate-in zoom-in-50 duration-300" />
                  ) : (
                    <div className="h-1.5 w-1.5 rounded-full bg-white/20 animate-pulse" />
                  )}
                </div>
                <p className={`text-sm font-semibold transition-colors duration-300 ${transferStep >= 1 ? 'text-white' : 'text-slate-500'}`}>
                  {currentOp === 'transfer' 
                    ? `Deducting ₹${transferAmount} from ${accounts.find(a => a.id === fromAccount)?.bank_name}...`
                    : 'Verifying account credentials...'}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className={`h-6 w-6 shrink-0 aspect-square rounded-full flex items-center justify-center transition-all duration-500 ${transferStep >= 3 ? 'bg-teal-500 shadow-lg shadow-teal-500/20' : 'bg-white/10'}`}>
                  {transferStep >= 3 ? (
                    <CheckCircle className="h-4 w-4 text-white animate-in zoom-in-50 duration-300" />
                  ) : (
                    <div className={`h-1.5 w-1.5 rounded-full bg-white/20 ${transferStep === 2 ? 'animate-pulse' : ''}`} />
                  )}
                </div>
                <p className={`text-sm font-semibold transition-colors duration-300 ${transferStep >= 2 ? 'text-white' : 'text-slate-500'}`}>
                  {currentOp === 'transfer'
                    ? 'Transferring via Digital Bridge...'
                    : 'Syncing manual balance data...'}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className={`h-6 w-6 shrink-0 aspect-square rounded-full flex items-center justify-center transition-all duration-500 ${transferStep >= 4 ? 'bg-teal-500 shadow-lg shadow-teal-500/20' : 'bg-white/10'}`}>
                  {transferStep >= 4 ? (
                    <CheckCircle className="h-4 w-4 text-white animate-in zoom-in-50 duration-300" />
                  ) : (
                    <div className={`h-1.5 w-1.5 rounded-full bg-white/20 ${transferStep === 3 ? 'animate-pulse' : ''}`} />
                  )}
                </div>
                <p className={`text-sm font-semibold transition-colors duration-300 ${transferStep >= 3 ? 'text-white' : 'text-slate-500'}`}>
                  {currentOp === 'transfer'
                    ? `Adding ₹${transferAmount} to ${accounts.find(a => a.id === toAccount)?.bank_name}...`
                    : 'Validating ledger consistency...'}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className={`h-6 w-6 shrink-0 aspect-square rounded-full flex items-center justify-center transition-all duration-500 ${transferStep === 4 ? 'bg-teal-500 shadow-lg shadow-teal-500/20' : 'bg-white/10'}`}>
                  {transferStep === 4 ? (
                    <CheckCircle className="h-4 w-4 text-white animate-in zoom-in-50 duration-300" />
                  ) : (
                    <div className="h-1.5 w-1.5 rounded-full bg-white/20" />
                  )}
                </div>
                <p className={`text-sm font-semibold transition-colors duration-300 ${transferStep >= 4 ? 'text-white' : 'text-slate-500'}`}>
                  {currentOp === 'transfer'
                    ? 'Finalizing Ledger Update...'
                    : 'Cloud synchronization complete.'}
                </p>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 📜 Pro Success Receipt */}
      {receiptData && createPortal(
        <div className="fixed inset-0 z-110 flex items-center justify-center p-4 bg-slate-950/95 backdrop-blur-2xl animate-in fade-in duration-500" style={{ position: 'fixed' }}>
          <div className="bg-white dark:bg-slate-900 w-full max-w-sm shadow-[0_0_100px_rgba(0,0,0,0.8)] relative animate-receipt-pop overflow-visible rounded-3xl">
            
            {/* Top Scalloped Edge - True Cutouts */}
            <div className="absolute top-0 left-0 right-0 flex justify-around px-4 -translate-y-1/2 pointer-events-none">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="h-6 w-6 bg-slate-950 rounded-full" />
              ))}
            </div>

            <button 
              onClick={() => {
                setTransferStatus('idle');
                setReceiptData(null);
              }}
              className="absolute top-6 right-6 z-20 p-2 bg-slate-100 dark:bg-slate-800 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Receipt Content */}
            <div className="p-8 relative overflow-hidden rounded-3xl">
               {/* Subliminal Watermark */}
               <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.02] rotate-[-25deg] select-none">
                 <span className="text-8xl font-black tracking-tighter uppercase whitespace-nowrap">Verified Secure</span>
               </div>

               <div className="relative z-10 text-center space-y-6">
                  <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                    <CheckCircle className="h-8 w-8" />
                  </div>
                  
                  <div className="space-y-1">
                    <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tighter italic">Transaction Receipt</h3>
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.4em]">Digital Asset Auth Record</p>
                  </div>

                  <div className="py-10 bg-slate-50 dark:bg-slate-950/40 rounded-4xl border-2 border-dashed border-slate-200 dark:border-slate-800/50">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Authorized Amount</p>
                    <p className="text-6xl font-black text-slate-900 dark:text-white tracking-tighter">
                      ₹{receiptData.amount.toLocaleString('en-IN')}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-10 text-left pt-2 pb-4 border-b border-slate-100 dark:border-slate-800/50">
                    <div className="space-y-1">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Debit From</p>
                      <p className="font-black text-slate-900 dark:text-slate-200 text-sm tracking-tight">{receiptData.from}</p>
                    </div>
                    <div className="space-y-1 text-right">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Credit To</p>
                      <p className="font-black text-slate-900 dark:text-slate-200 text-sm tracking-tight">{receiptData.to}</p>
                    </div>
                  </div>

                  <div className="pt-4 flex justify-between items-end">
                    <div className="text-left space-y-1">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Credential Ref</p>
                      <p className="text-[10px] font-mono font-bold text-slate-500 tracking-tight">{receiptData.txnId}</p>
                    </div>
                    <div className="text-right space-y-1">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Time Issued</p>
                      <p className="text-[10px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-tight">
                        {receiptData.date}
                        <span className="block text-[8px] opacity-60 font-bold">{receiptData.time}</span>
                      </p>
                    </div>
                  </div>
               </div>
            </div>

            {/* Bottom Section with Action Buttons */}
            <div className="p-8 pt-0 relative">
               {/* Middle Perforation Line */}
               <div className="absolute top-0 left-0 right-0 border-t-2 border-dashed border-slate-100 dark:border-slate-800/50 -translate-y-4" />

               <div className="grid grid-cols-5 gap-3 relative z-10">
                <button 
                  className="col-span-1 h-16 bg-slate-50 dark:bg-slate-800/50 text-slate-400 rounded-2xl flex items-center justify-center border border-slate-200 dark:border-slate-800 transition-all"
                  title="Share Receipt"
                >
                  <Share2 className="h-5 w-5" />
                </button>
                <button 
                  onClick={() => {
                    setTransferStatus('idle');
                    setReceiptData(null);
                    setFromAccount('');
                    setToAccount('');
                    setTransferAmount('');
                  }}
                  className="col-span-4 h-16 bg-white/5 hover:bg-white/10 text-emerald-400 rounded-2xl font-black uppercase tracking-[0.3em] text-xs border border-emerald-500/30 hover:border-emerald-500 transition-all shadow-[0_0_20px_rgba(16,185,129,0.1)] hover:shadow-[0_0_30px_rgba(16,185,129,0.2)]"
                >
                  Finalize & Close
                </button>
              </div>
            </div>

            {/* Bottom Scalloped Edge - True Cutouts */}
            <div className="absolute bottom-0 left-0 right-0 flex justify-around px-4 translate-y-1/2 pointer-events-none">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="h-6 w-6 bg-slate-950 rounded-full" />
              ))}
            </div>
          </div>
        </div>,
        document.body
      )}
      <style>{`
        @keyframes liquid-flow {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        .animate-liquid-flow {
          animation: liquid-flow 3s infinite linear;
        }
        .perspective-1000 {
          perspective: 1000px;
        }
        @keyframes verified-pulse {
          0% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.1); opacity: 0.8; }
          100% { transform: scale(1); opacity: 1; }
        }
        .animate-verified-pulse {
          animation: verified-pulse 2s infinite ease-in-out;
        }
      `}</style>
    </div>
  );
}
