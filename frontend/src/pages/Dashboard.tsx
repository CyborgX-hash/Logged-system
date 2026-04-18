import { useEffect, useState } from 'react';
import api from '../lib/api';
import { Card, Button, Input } from '../components/ui';
import { Activity, Database, Zap, RefreshCw, AlertTriangle, ShieldCheck, Clock, Save, Info, CheckCircle, ServerCrash } from 'lucide-react';
import { format } from 'date-fns';

export default function Dashboard() {
  const [wallet, setWallet] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [health, setHealth] = useState<any>(null);
  const [snapshot, setSnapshot] = useState<any>(null);
  const [amount, setAmount] = useState('');
  const [username, setUsername] = useState('Saksham');
  const [recovering, setRecovering] = useState(false);
  const [metrics, setMetrics] = useState<any>(null);

  const [activeWalletId, setActiveWalletId] = useState<string | null>(localStorage.getItem('activeWalletId'));

  const setWalletIdSafe = (id: string | null) => {
    setActiveWalletId(id);
    if (id) localStorage.setItem('activeWalletId', id);
    else localStorage.removeItem('activeWalletId');
  };

  const fetchData = async () => {
    try {
      const targetId = localStorage.getItem('activeWalletId');

      const hRes = await api.get(targetId ? `/demo/health?walletId=${targetId}` : '/demo/health');
      setHealth(hRes.data.data);

      if (targetId) {
        try {
          const wStateRes = await api.get(`/wallets/${targetId}`);
          setWallet(wStateRes.data.data);
        } catch {
          setWallet({ id: targetId, wiped: true }); 
        }

        try {
          const eRes = await api.get(`/events/${targetId}`);
          setEvents(eRes.data.data);
          
          if (eRes.data.data.length === 0) {
             setWalletIdSafe(null);
             setWallet(null);
             setSnapshot(null);
             setMetrics(null);
             return;
          }
        } catch {}

        try {
           const snapRes = await api.get(`/snapshots/${targetId}`);
           setSnapshot(snapRes.data.data);
        } catch {}
      } else {
        setWallet(null);
        setEvents([]);
        setSnapshot(null);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchData();
    const intv = setInterval(fetchData, 3000);
    return () => clearInterval(intv);
  }, []);

  const handleAction = async (action: () => Promise<any>, successCallback?: (data:any) => void) => {
    try {
      const res = await action();
      if (successCallback) successCallback(res);
      await fetchData();
    } catch (e: any) {
      alert(e?.response?.data?.error || e.message);
    }
  };

  const triggerRecovery = async () => {
    if (!activeWalletId || recovering) return;
    setRecovering(true);
    setMetrics(null);
    try {
      const res = await api.post(`/recovery/${activeWalletId}`);
      setMetrics(res.data.metrics);
      alert('Recovery Successful!');
    } catch(e: any) {
      alert(e?.response?.data?.error || 'Recovery Failed');
    } finally {
      await fetchData();
      setRecovering(false);
    }
  };

  return (
    <div className="min-h-screen p-8 bg-[#0b0c10] text-[#c5c6c7] font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header */}
        <header className="flex justify-between items-center pb-6 border-b border-[#1f2833]">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight text-white flex items-center gap-3">
              <Zap className="text-[#66fcf1]" /> ChronoVault Engine
            </h1>
            <p className="text-[#c5c6c7] mt-2 font-medium">Event-Sourced Recovery & State Reconstruction Platform</p>
          </div>
          <div className="flex gap-4 items-center">
            <Button variant="outline" className="active:scale-95 transition-transform" onClick={() => {
              setWalletIdSafe(null);
              setMetrics(null);
              handleAction(() => api.post('/demo/reset'));
            }}>
              Reset Demo
            </Button>
          </div>
        </header>

        {/* Global Architecture Branding */}
        {!wallet && (
           <Card className="p-8 glass-card border-none ring-1 ring-[#66fcf1]/20 text-center space-y-4">
              <h2 className="text-2xl font-bold text-white flex items-center justify-center gap-2">
                 <ShieldCheck className="text-[#66fcf1] w-8 h-8" /> Beyond Wallets: A Generic Recovery Architecture
              </h2>
              <p className="text-[#c5c6c7] max-w-3xl mx-auto leading-relaxed">
                 ChronoVault treats the <strong>Event Store as the absolute Single Source of Truth</strong>. 
                 Any database table or cache is strictly a disposable read-model projection. 
                 Whether it's E-Commerce Orders, Inventory Systems, or Financial Ledgers, if the derived state databases completely blow up, the Recovery Engine will deterministically reconstruct the universe.
              </p>
           </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column: Actions & Crash Simulation */}
          <div className="space-y-6">
            <Card className="p-6 glass-card">
              <h2 className="text-xl font-bold text-white mb-4">Demo Domain: Wallet</h2>
              
              {!wallet && (
                <div className="space-y-4">
                  <Input value={username} onChange={e => setUsername(e.target.value)} placeholder="User Name" className="bg-[#0b0c10] border-[#45a29e] text-white" />
                  <Button className="w-full bg-[#66fcf1] text-[#0b0c10] font-bold hover:bg-[#45a29e]" onClick={() => handleAction(
                     () => api.post('/wallets/create', { userName: username }),
                     (res) => setWalletIdSafe(res.data.data.id)
                  )}>
                    Initialize Wallet Source
                  </Button>
                </div>
              )}

              {wallet && !wallet.wiped && (
                <div className="space-y-4">
                  <div className="p-4 bg-[#0b0c10]/60 rounded-xl border border-[#45a29e]/50 shadow-inner">
                     <div className="flex justify-between items-center mb-1">
                        <span className="text-sm">Derived Balance</span>
                        <span className="text-sm text-gray-500">v{wallet.version}</span>
                     </div>
                     <span className="text-3xl font-bold text-[#66fcf1]">${wallet.balance}</span>
                  </div>
                  
                  <div className="flex gap-2">
                    <Input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="Amount" className="bg-[#0b0c10] border-[#1f2833] text-white" />
                  </div>
                  <div className="flex gap-2">
                    <Button className="flex-1 bg-green-500/90 hover:bg-green-400 text-black font-bold active:scale-95 transition-all shadow-[0_0_15px_rgba(34,197,94,0.3)] hover:shadow-[0_0_20px_rgba(34,197,94,0.5)]" onClick={() => handleAction(() => api.post(`/wallets/${activeWalletId}/deposit`, { amount }))}>Deposit</Button>
                    <Button className="flex-1 bg-orange-500/90 hover:bg-orange-400 text-black font-bold active:scale-95 transition-all shadow-[0_0_15px_rgba(249,115,22,0.3)] hover:shadow-[0_0_20px_rgba(249,115,22,0.5)]" onClick={() => handleAction(() => api.post(`/wallets/${activeWalletId}/withdraw`, { amount }))}>Withdraw</Button>
                  </div>
                </div>
              )}

              {wallet?.wiped && (
                 <div className="p-5 mt-4 bg-red-950/40 border border-red-500/50 rounded-lg text-center space-y-2">
                   <ServerCrash className="w-8 h-8 text-red-500 mx-auto animate-pulse" />
                   <h3 className="font-bold text-red-400">Derived State Lost!</h3>
                   <p className="text-xs text-red-300">
                     The Projection tables are completely missing.<br/>
                     Active Identity: <span className="font-mono text-[10px]">{activeWalletId}</span>
                   </p>
                 </div>
              )}
            </Card>

            {/* Health Checklist - Advanced */}
            {wallet && health && (
               <Card className="p-4 bg-[#0b0c10] border-[#1f2833] space-y-4">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider border-b border-[#1f2833] pb-2">System Health Parity</h3>
                  
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-xs">
                       <span className="flex items-center gap-2"><Database className="w-3 h-3"/> Event Store</span>
                       {health.eventStore.reachable ? <span className="text-green-400">ONLINE</span> : <span className="text-red-500">OFFLINE</span>}
                    </div>
                    <div className="flex justify-between items-center text-[10px] text-gray-500">
                      <span>Total Logs: {health.eventStore.totalEvents}</span>
                      <span>Latest: v{health.eventStore.latestVersion}</span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-xs">
                       <span className="flex items-center gap-2"><Info className="w-3 h-3"/> Read Model Server</span>
                       {health.readModel.exists ? <span className="text-green-400">EXISTS</span> : <span className="text-red-500">MISSING</span>}
                    </div>
                    <div className="flex justify-between items-center text-[10px] text-gray-500">
                      <span>Cached Balance: ${health.readModel.balance}</span>
                      <span>Projection: v{health.readModel.version}</span>
                    </div>
                  </div>

                  <div className="flex justify-between items-center text-xs pt-1 border-t border-[#1f2833]">
                     <span className="flex items-center gap-2"><Activity className="w-3 h-3"/> In-Memory Cache</span>
                     {health.cache.populated ? <span className="text-green-400 px-1 py-0.5 rounded bg-green-500/10">POPULATED</span> : <span className="text-red-500 px-1 py-0.5 rounded bg-red-500/10">EMPTY</span>}
                  </div>

                  <div className="flex justify-between items-center text-xs pt-1 border-t border-[#1f2833]">
                     <span className="flex items-center gap-2 font-bold"><RefreshCw className="w-3 h-3"/> Consistency Match</span>
                     {health.consistency.isExactMatch ? <span className="text-[#66fcf1] border border-[#66fcf1]/30 px-2 py-0.5 rounded">EXACT PARITY</span> : <span className="text-red-500 px-2 py-0.5 rounded border border-red-500/30">MISMACHED / NULL</span>}
                  </div>
               </Card>
            )}

            {wallet && (
              <Card className="p-6 bg-red-950/40 border-red-900 shadow-[0_0_15px_rgba(220,38,38,0.2)]">
                <h2 className="text-xl font-bold text-red-400 mb-4 flex items-center gap-2"><AlertTriangle /> Simulate Crash</h2>
                <div className="space-y-3">
                  <Button variant="destructive" className="w-full bg-orange-950/80 hover:bg-orange-700 text-orange-200" onClick={() => handleAction(() => api.post('/simulate-crash/cache'))}>
                    Wipe Speed Cache Only
                  </Button>
                  <Button variant="destructive" className="w-full bg-red-900/80 hover:bg-red-700 text-white" onClick={() => handleAction(() => api.post('/simulate-crash/read-model'))}>
                    Crash Local Read Model
                  </Button>
                  <Button variant="destructive" className="w-full h-14 text-lg font-black bg-red-600 hover:bg-red-500 text-white border-2 border-red-400 shadow-xl" onClick={() => {
                     handleAction(() => api.post('/simulate-crash/full-derived-state'));
                     setMetrics(null);
                  }}>
                    🚨 DESTROY DERIVED STATE
                  </Button>
                  <p className="text-[10px] text-center text-red-300">This simulates catastrophic data-center failure to Projection & Cache DBs.</p>
                </div>
              </Card>
            )}
          </div>

          {/* Middle Column: Snapshot & Event Timeline */}
          <div className="lg:col-span-1 space-y-6">
            
            {wallet && (
              <Card className="p-6 glass-card border-t-[#66fcf1]/50 border-t-2">
                 <div className="flex justify-between items-center mb-3">
                    <h2 className="text-sm font-bold text-[#66fcf1] flex items-center gap-2 uppercase tracking-wide"><Save className="w-4 h-4"/> Checkpoint Engine</h2>
                 </div>
                 {snapshot ? (
                    <div className="bg-[#0b0c10] p-3 rounded-lg border border-[#45a29e]/20 text-sm space-y-2 mb-4">
                       <div className="flex justify-between"><span className="text-gray-400">Snapshot Exists</span><span className="text-green-400 flex items-center gap-1"><CheckCircle className="w-3 h-3"/> YES</span></div>
                       <div className="flex justify-between"><span className="text-gray-400">Captured Version</span><span className="text-white font-mono">v{snapshot.lastVersion}</span></div>
                       <div className="flex justify-between"><span className="text-gray-400">Recorded Balance</span><span className="text-[#66fcf1] font-bold">${snapshot.state.balance}</span></div>
                       {snapshot.createdAt && (
                         <div className="flex justify-between pt-1 border-t border-[#1f2833] mt-1"><span className="text-gray-400">Created At</span><span className="text-white text-xs">{format(new Date(snapshot.createdAt), 'MMM dd, HH:mm:ss')}</span></div>
                       )}
                    </div>
                 ) : (
                    <p className="text-xs text-gray-500 mb-4 italic">No snapshots exist for this timeline yet.</p>
                 )}
                 <Button variant="outline" className="w-full border-[#45a29e] text-[#66fcf1] hover:bg-[#45a29e] hover:text-white transition-all shadow-[0_0_10px_rgba(102,252,241,0.1)]" onClick={async () => {
                   await handleAction(() => api.post(`/snapshots/${activeWalletId}`));
                   alert("Snapshot Captured Successfully.");
                 }}>
                   Capture State Snapshot
                 </Button>
              </Card>
            )}

            <Card className="p-6 h-full min-h-[400px] glass-card">
               <div className="flex justify-between items-center mb-6">
                 <h2 className="text-xl font-bold text-white flex items-center gap-2"><Clock /> Immutable Event Store</h2>
                 <span className="text-xs bg-[#45a29e] text-[#0b0c10] px-2 py-1 rounded font-bold">{events.length} Events</span>
               </div>
               
               <div className="space-y-4 overflow-y-auto max-h-[50vh] pr-2">
                 {events.map((e) => (
                   <div key={`${e.aggregateId}-${e.version}`} className="relative pl-6 pb-4 border-l border-[#45a29e]/30 pt-1 last:border-0 last:pb-0">
                     <div className="absolute w-3 h-3 bg-[#66fcf1] rounded-full -left-[6.5px] top-2 shadow-[0_0_10px_#66fcf1]"></div>
                     <div className="bg-[#0b0c10] p-3 rounded border border-[#1f2833]">
                       <div className="flex justify-between text-xs mb-1">
                         <span className="text-[#45a29e] font-mono">v{e.version}</span>
                         <span className="text-muted-foreground">{format(new Date(e.timestamp), 'HH:mm:ss')}</span>
                       </div>
                       <p className="font-bold text-white text-sm mb-2">{e.eventType}</p>
                       <pre className="text-xs text-[#c5c6c7] overflow-x-auto bg-[#1f2833] p-2 rounded">
                         {JSON.stringify(e.payload, null, 2)}
                       </pre>
                     </div>
                   </div>
                 ))}
                 {events.length === 0 && <p className="text-center text-muted-foreground italic mt-10">No logs found.</p>}
               </div>
            </Card>
          </div>

          {/* Right Column: Recovery Engine & Metrics */}
          <div className="lg:col-span-1 space-y-6">
            <Card className="p-6 glass-card border-t-4 border-t-[#66fcf1]">
               <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2"><ShieldCheck className="text-[#66fcf1] w-6 h-6" /> Recovery Engine</h2>
               
               <div className="space-y-6">
                 <p className="text-sm text-[#c5c6c7] leading-relaxed">
                   When derived databases are corrupted or destroyed, the Recovery Engine intercepts the identity, pulls the latest Snapshot, and deterministically replays all missing events to recreate absolute state parity.
                 </p>
                 
                 <Button 
                   className="w-full h-16 text-lg tracking-wide font-black bg-gradient-to-r from-[#45a29e] to-[#66fcf1] text-[#0b0c10] hover:shadow-[0_0_30px_#66fcf1]/40 active:scale-95 transition-all disabled:opacity-50 disabled:scale-100"
                   disabled={!activeWalletId || recovering}
                   onClick={triggerRecovery}
                 >
                   {recovering ? <RefreshCw className="animate-spin mr-2" /> : <RefreshCw className="mr-2" />}
                   {recovering ? 'Reconstructing State...' : 'Trigger Global Recovery'}
                 </Button>

                 {recovering && (
                   <div className="pt-4">
                     <div className="h-2 w-full bg-[#0b0c10] rounded overflow-hidden">
                       <div className="h-full bg-[#66fcf1] w-full animate-pulse transition-all duration-1000 ease-in-out"></div>
                     </div>
                     <p className="text-xs text-center mt-2 text-[#45a29e] animate-pulse">Computing Deterministic Truth...</p>
                   </div>
                 )}
               </div>
            </Card>

            {/* Rich Metrics Panel */}
            {metrics && (
               <Card className="p-5 bg-[#0b0c10] border-[#66fcf1] border-2 shadow-[0_0_15px_rgba(102,252,241,0.15)] relative overflow-hidden">
                  <div className={`absolute top-0 right-0 p-2 text-[#0b0c10] font-bold text-[10px] uppercase rounded-bl-lg ${metrics.status === 'success' ? 'bg-[#66fcf1]' : 'bg-red-500'}`}>
                    {metrics.status}
                  </div>
                  <h3 className="text-md font-bold text-white mb-4 border-b border-[#1f2833] pb-2">Recovery Diagnostics Tracker</h3>
                  <div className="space-y-2 text-xs">
                     <div className="flex justify-between">
                        <span className="text-gray-400">Target Identity</span>
                        <span className="font-mono text-[10px] text-white">{metrics.walletId}</span>
                     </div>
                     <div className="flex justify-between">
                        <span className="text-gray-400">Snapshot Accelerated</span>
                        <span className="font-mono text-white">{metrics.snapshotUsed ? `Yes (v${metrics.snapshotVersion})` : 'No'}</span>
                     </div>
                     <div className="flex justify-between">
                        <span className="text-gray-400">Total Events Swept</span>
                        <span className="font-mono text-white">{metrics.totalEventsFound}</span>
                     </div>
                     <div className="flex justify-between">
                        <span className="text-gray-400">Events Mathematically Replayed</span>
                        <span className="font-mono text-white">{metrics.eventsReplayed}</span>
                     </div>
                     <div className="flex justify-between border-t border-[#1f2833] pt-2">
                        <span className="text-gray-400">Engine Execution Time</span>
                        <span className="font-mono text-[#66fcf1] font-bold">{metrics.durationMs} ms</span>
                     </div>
                     <div className="flex justify-between">
                        <span className="text-gray-400">Started At</span>
                        <span className="font-mono text-[#c5c6c7]">{format(new Date(metrics.recoveryStartTime), 'HH:mm:ss')}</span>
                     </div>
                     <div className="flex justify-between border-t border-[#1f2833] mt-2 pt-2">
                        <span className="text-gray-400">Rebuilt Projection (SQLite)</span>
                        <span className="text-green-400">{metrics.projectionRestored ? 'SUCCESS' : 'FAIL'}</span>
                     </div>
                     <div className="flex justify-between">
                        <span className="text-gray-400">Repopulated Cache (Memory)</span>
                        <span className="text-green-400">{metrics.cacheRepopulated ? 'SUCCESS' : 'FAIL'}</span>
                     </div>
                     <div className="flex justify-between border-t border-[#1f2833] pt-2">
                        <span className="text-[#66fcf1] font-bold">STATE PARITY VERIFIED</span>
                        <span className="font-bold text-[#66fcf1]">v{metrics.finalVersion} | ${metrics.finalBalance}</span>
                     </div>
                  </div>
               </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
