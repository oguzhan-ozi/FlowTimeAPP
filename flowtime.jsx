import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Play, Pause, RefreshCw, Settings, Moon, Sun, Coffee, 
  Plus, Minus, X, User, BarChart2, Trash2, History, Timer,
  Download, Upload
} from 'lucide-react';

// --- YARDIMCI FONKSİYONLAR ---

const formatTime = (seconds) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
   
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

const getTodayDate = () => new Date().toISOString().split('T')[0];

const generateLast7Days = () => {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().split('T')[0]);
  }
  return days;
};

export default function App() {
  // --- STATE YÖNETİMİ ---
  const [activeTab, setActiveTab] = useState('timer'); // 'timer' | 'profile'
  const [mode, setMode] = useState('idle'); // 'idle', 'working', 'break'
   
  const [timer, setTimer] = useState(0); // Saniye cinsinden aktif sayaç
  const [totalWorkTime, setTotalWorkTime] = useState(0); // Toplam birikmiş süre
  const [initialBreakTime, setInitialBreakTime] = useState(0); // Molanın başlangıç süresi
   
  const [isActive, setIsActive] = useState(false);
   
  // Geçmiş Verisi (LocalStorage)
  const [history, setHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('flowtimeHistory');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  // Tema Ayarları
  const [theme, setTheme] = useState('light'); 
  const [showSettings, setShowSettings] = useState(false);

  const intervalRef = useRef(null);
  const fileInputRef = useRef(null); // Dosya yükleme için ref

  // --- EFEKTLER ---

  // History değişince kaydet
  useEffect(() => {
    localStorage.setItem('flowtimeHistory', JSON.stringify(history));
  }, [history]);

  // Timer Mantığı
  useEffect(() => {
    if (isActive) {
      intervalRef.current = setInterval(() => {
        if (mode === 'break') {
          setTimer((prev) => {
            if (prev <= 1) {
               handleBreakComplete(); 
               return 0;
            }
            return prev - 1;
          });
        } else {
          setTimer((prev) => prev + 1);
        }
      }, 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [isActive, mode, timer]);

  // --- IMPORT / EXPORT İŞLEMLERİ ---

  const handleExport = () => {
    const dataStr = JSON.stringify(history, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `flowtime_yedek_${getTodayDate()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleImportFile = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const importedData = JSON.parse(e.target.result);
        if (Array.isArray(importedData)) {
          // Basit bir doğrulama: Eğer array ise kabul et
          if(confirm(`Bu dosya mevcut verilerin üzerine ${importedData.length} kayıt ekleyecek. Mevcut veriler silinsin mi? \n\n'Tamam': Mevcutları silip yenisini yükle.\n'İptal': Mevcutların üzerine ekle.`)) {
             setHistory(importedData);
          } else {
             // Birleştirme mantığı (ID çakışmasını önlemek için basitçe ekliyoruz)
             const newHistory = [...history, ...importedData];
             // Tekrar eden ID'leri temizle (opsiyonel ama sağlıklı)
             const uniqueHistory = Array.from(new Map(newHistory.map(item => [item.id, item])).values());
             setHistory(uniqueHistory);
          }
          alert("Veriler başarıyla yüklendi!");
          setShowSettings(false);
        } else {
          alert("Hatalı dosya formatı.");
        }
      } catch (error) {
        alert("Dosya okunamadı veya bozuk.");
      }
    };
    reader.readAsText(file);
    // Input'u sıfırla ki aynı dosyayı tekrar seçebilelim
    event.target.value = '';
  };

  // --- VERİ KAYIT FONKSİYONLARI ---

  const saveHistory = (type, durationSeconds) => {
    if (durationSeconds < 60) return; 
    
    const newEntry = {
      id: Date.now(), // Unique ID
      date: getTodayDate(),
      type: type, 
      duration: durationSeconds
    };
    setHistory(prev => [...prev, newEntry]);
  };

  const handleBreakComplete = () => {
    const breakTaken = initialBreakTime; 
    saveHistory('break', breakTaken);
    
    setIsActive(false);
    setMode('idle');
  };

  // --- AKSİYONLAR ---

  const startFlow = () => {
    setMode('working');
    setIsActive(true);
    if (mode === 'idle') {
        setTimer(0);
        setTotalWorkTime(0);
    }
  };

  const toggleTimer = () => setIsActive(!isActive);

  const handleDistraction = () => {
    setTotalWorkTime((prev) => prev + timer);
    setTimer(0);
  };

  const finishSession = () => {
    setIsActive(false);
    const sessionTotal = totalWorkTime + timer;
    
    saveHistory('work', sessionTotal);

    const calculatedBreak = Math.ceil(sessionTotal * 0.30);
    const finalBreak = calculatedBreak > 60 ? calculatedBreak : 60;
    
    setTimer(finalBreak);
    setInitialBreakTime(finalBreak);
    setMode('break');
    setTotalWorkTime(sessionTotal);
  };

  const startBreak = () => setIsActive(true);

  const adjustBreak = (amount) => {
    setTimer((prev) => {
        const newVal = Math.max(0, prev + amount);
        setInitialBreakTime(newVal);
        return newVal;
    });
  };

  const resetApp = () => {
    if (mode === 'break') {
        const timeSpentInBreak = initialBreakTime - timer;
        if (timeSpentInBreak > 0) {
            saveHistory('break', timeSpentInBreak);
        }
    }
    
    setIsActive(false);
    setMode('idle');
    setTimer(0);
    setTotalWorkTime(0);
  };

  const clearHistory = () => {
    if(confirm('Tüm geçmiş verilerin silinecek. Emin misin?')) {
        setHistory([]);
    }
  };

  // --- İSTATİSTİK HESAPLAMALARI ---
  const stats = useMemo(() => {
    const totalWork = history.filter(h => h.type === 'work').reduce((acc, curr) => acc + curr.duration, 0);
    const totalBreak = history.filter(h => h.type === 'break').reduce((acc, curr) => acc + curr.duration, 0);
    
    const last7Days = generateLast7Days();
    const dailyStats = last7Days.map(date => {
        const dayEntries = history.filter(h => h.date === date);
        const work = dayEntries.filter(h => h.type === 'work').reduce((acc, curr) => acc + curr.duration, 0);
        const brk = dayEntries.filter(h => h.type === 'break').reduce((acc, curr) => acc + curr.duration, 0);
        return { date, work: Math.floor(work / 60), break: Math.floor(brk / 60) };
    });
    
    const maxVal = Math.max(...dailyStats.map(d => Math.max(d.work, d.break)), 60);

    return { totalWork, totalBreak, dailyStats, maxVal };
  }, [history]);


  // --- STİL SINIFLARI ---
  const isDark = theme === 'dark';
  const bgClass = isDark ? 'bg-black' : 'bg-gray-50';
  const textClass = isDark ? 'text-white' : 'text-gray-800';
  const subTextClass = isDark ? 'text-zinc-500' : 'text-gray-400';
  const cardClass = isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-gray-200';
  const buttonPrimary = isDark 
    ? 'bg-white text-black hover:bg-gray-200' 
    : 'bg-black text-white hover:bg-gray-800';
  const buttonSecondary = isDark 
    ? 'bg-zinc-800 text-white hover:bg-zinc-700' 
    : 'bg-gray-200 text-gray-800 hover:bg-gray-300';

  return (
    <div className={`min-h-screen transition-colors duration-300 flex flex-col ${bgClass} ${textClass} font-sans pb-20`}>
      
      {/* Gizli Dosya Inputu */}
      <input 
        type="file" 
        accept=".json" 
        ref={fileInputRef} 
        onChange={handleImportFile} 
        style={{ display: 'none' }} 
      />

      {/* --- HEADER --- */}
      <header className="p-4 sm:p-6 flex justify-between items-center w-full max-w-2xl mx-auto z-10">
        <h1 className="text-xl font-bold tracking-tight flex items-center gap-2">
          <div className={`w-3 h-3 rounded-full ${isActive ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`}></div>
          Flowtime
        </h1>
        <button 
          onClick={() => setShowSettings(true)}
          className={`p-2 rounded-full transition-all ${isDark ? 'hover:bg-zinc-800' : 'hover:bg-gray-200'}`}
        >
          <Settings size={20} />
        </button>
      </header>

      {/* --- MAIN CONTENT --- */}
      <main className="flex-1 flex flex-col w-full max-w-md mx-auto p-4 relative">
        
        {/* === TIMER TAB === */}
        {activeTab === 'timer' && (
          <div className="flex-1 flex flex-col justify-center items-center w-full animate-fade-in">
            
            {/* IDLE */}
            {mode === 'idle' && (
              <div className="text-center animate-fade-in-up">
                <h2 className={`text-4xl font-light mb-2 ${subTextClass}`}>Hazır mısın?</h2>
                <p className="mb-12 text-sm opacity-60">Flowtime tekniği ile akışta kal.</p>
                <button 
                  onClick={startFlow}
                  className={`group relative inline-flex h-24 w-24 items-center justify-center overflow-hidden rounded-full ${buttonPrimary} transition-all duration-300 hover:scale-105 shadow-2xl`}
                >
                  <Play size={32} className="ml-1" />
                  <div className="absolute inset-0 rounded-full ring-4 ring-white/20 group-hover:ring-white/40 transition-all"></div>
                </button>
              </div>
            )}

            {/* WORKING */}
            {mode === 'working' && (
              <div className="flex flex-col items-center w-full">
                <div className={`px-4 py-1 rounded-full text-xs font-semibold tracking-wider uppercase mb-8 ${isDark ? 'bg-zinc-900 text-green-400' : 'bg-green-100 text-green-700'}`}>
                  Odak Modu
                </div>
                <div className={`font-mono text-7xl sm:text-8xl font-bold tracking-tighter mb-2 tabular-nums`}>
                  {formatTime(timer)}
                </div>
                <div className={`flex flex-col items-center min-h-[60px] mb-8 transition-opacity duration-500 ${totalWorkTime > 0 ? 'opacity-100' : 'opacity-0'}`}>
                   <span className={`text-xs uppercase tracking-widest ${subTextClass} mb-1`}>Toplam Oturum</span>
                   <span className={`text-xl font-mono ${subTextClass}`}>{formatTime(totalWorkTime + timer)}</span>
                </div>
                <div className="flex flex-col gap-4 w-full max-w-xs">
                    <div className="flex gap-4 justify-center">
                        <button onClick={toggleTimer} className={`flex-1 py-4 rounded-2xl flex items-center justify-center gap-2 font-medium transition-transform active:scale-95 ${buttonPrimary}`}>
                            {isActive ? <><Pause size={20} /> Duraklat</> : <><Play size={20} /> Devam Et</>}
                        </button>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <button onClick={handleDistraction} className={`py-3 rounded-xl flex flex-col items-center justify-center text-sm gap-1 transition-colors ${isDark ? 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-red-400' : 'bg-gray-100 text-gray-500 hover:bg-gray-200 hover:text-red-500'}`}>
                            <RefreshCw size={18} /> <span>Odak Dağıldı</span>
                        </button>
                        <button onClick={finishSession} className={`py-3 rounded-xl flex flex-col items-center justify-center text-sm gap-1 transition-colors ${isDark ? 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-blue-400' : 'bg-gray-100 text-gray-500 hover:bg-gray-200 hover:text-blue-500'}`}>
                            <Coffee size={18} /> <span>Mola Ver</span>
                        </button>
                    </div>
                </div>
              </div>
            )}

            {/* BREAK */}
            {mode === 'break' && (
              <div className="flex flex-col items-center w-full">
                 <div className={`px-4 py-1 rounded-full text-xs font-semibold tracking-wider uppercase mb-8 ${isDark ? 'bg-zinc-900 text-blue-400' : 'bg-blue-100 text-blue-700'}`}>
                  Dinlenme Zamanı
                </div>
                <div className={`font-mono text-7xl sm:text-8xl font-bold tracking-tighter mb-4 tabular-nums ${isActive ? 'text-blue-500' : subTextClass}`}>
                  {formatTime(timer)}
                </div>
                <p className={`text-sm mb-8 text-center max-w-[200px] ${subTextClass}`}>
                  Mola süresi doluyor. Biraz hareket et.
                </p>
                <div className="flex items-center gap-6 mb-10">
                    <button onClick={() => adjustBreak(-60)} className={`p-3 rounded-full hover:scale-110 transition-transform ${buttonSecondary}`}><Minus size={20} /></button>
                    {!isActive ? (
                        <button onClick={startBreak} className={`px-8 py-3 rounded-full font-bold shadow-lg transform hover:-translate-y-1 transition-all ${buttonPrimary}`}>Devam Et</button>
                    ) : (
                        <button onClick={() => setIsActive(false)} className={`px-8 py-3 rounded-full font-bold shadow-lg ${buttonSecondary}`}>Durdur</button>
                    )}
                    <button onClick={() => adjustBreak(60)} className={`p-3 rounded-full hover:scale-110 transition-transform ${buttonSecondary}`}><Plus size={20} /></button>
                </div>
                <button onClick={resetApp} className={`text-sm flex items-center gap-2 hover:underline opacity-60 hover:opacity-100 transition-opacity`}>
                    <X size={16} /> Molayı Bitir / Yeni Oturum
                </button>
              </div>
            )}
          </div>
        )}

        {/* === PROFILE TAB === */}
        {activeTab === 'profile' && (
          <div className="animate-fade-in w-full space-y-6">
            
            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
                <div className={`p-3 rounded-2xl ${isDark ? 'bg-zinc-800 text-white' : 'bg-gray-200 text-black'}`}>
                    <User size={24} />
                </div>
                <div>
                    <h2 className="text-xl font-bold">İstatistikler</h2>
                    <p className={`text-xs ${subTextClass}`}>Haftalık performans özeti</p>
                </div>
            </div>

            {/* Özet Kartları */}
            <div className="grid grid-cols-2 gap-3">
                <div className={`p-4 rounded-2xl border ${cardClass}`}>
                    <div className="text-xs font-bold uppercase tracking-wider opacity-60 mb-2 flex items-center gap-1">
                        <Timer size={12} /> Toplam Odak
                    </div>
                    <div className="text-2xl font-mono font-bold">
                        {Math.floor(stats.totalWork / 3600)}<span className="text-sm opacity-50">sa</span> {Math.floor((stats.totalWork % 3600) / 60)}<span className="text-sm opacity-50">dk</span>
                    </div>
                </div>
                <div className={`p-4 rounded-2xl border ${cardClass}`}>
                    <div className="text-xs font-bold uppercase tracking-wider opacity-60 mb-2 flex items-center gap-1">
                        <History size={12} /> Oturum Sayısı
                    </div>
                    <div className="text-2xl font-mono font-bold">
                        {history.filter(h => h.type === 'work').length}
                    </div>
                </div>
            </div>

            {/* Grafik */}
            <div className={`p-6 rounded-3xl border ${cardClass} shadow-sm`}>
                <div className="flex justify-between items-center mb-6">
                    <h3 className="font-bold flex items-center gap-2 text-sm">
                        <BarChart2 size={16} className="text-green-500"/> Son 7 Gün (Dk)
                    </h3>
                </div>
                
                <div className="flex items-end justify-between h-40 gap-2">
                    {stats.dailyStats.map((d, i) => {
                        const workH = Math.max(5, (d.work / stats.maxVal) * 100);
                        const breakH = Math.max(5, (d.break / stats.maxVal) * 100);
                        const dayName = new Date(d.date).toLocaleDateString('tr-TR', { weekday: 'short' });
                        
                        return (
                            <div key={i} className="flex flex-col items-center gap-2 flex-1 h-full justify-end group cursor-default">
                                <div className="w-full flex items-end justify-center gap-1 h-full relative">
                                     {/* Tooltip */}
                                    <div className={`absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 rounded text-[10px] whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none ${isDark ? 'bg-zinc-700 text-white' : 'bg-gray-800 text-white'}`}>
                                        {d.work}dk / {d.break}dk
                                    </div>

                                    {/* Work Bar */}
                                    <div 
                                        style={{ height: `${workH}%` }} 
                                        className={`w-2.5 sm:w-4 rounded-t-sm transition-all duration-500 ${d.work > 0 ? 'bg-green-500' : 'bg-zinc-800/20'}`} 
                                    />
                                    {/* Break Bar */}
                                    <div 
                                        style={{ height: `${breakH}%` }} 
                                        className={`w-1.5 sm:w-2 rounded-t-sm transition-all duration-500 opacity-50 ${d.break > 0 ? 'bg-blue-500' : 'bg-zinc-800/10'}`} 
                                    />
                                </div>
                                <span className="text-[9px] uppercase font-bold opacity-40">{dayName}</span>
                            </div>
                        )
                    })}
                </div>
            </div>

            {/* Geçmiş Listesi */}
            <div className={`rounded-2xl border overflow-hidden ${cardClass}`}>
                <div className={`p-4 border-b flex justify-between items-center ${isDark ? 'border-zinc-800' : 'border-gray-200'}`}>
                    <h3 className="text-sm font-bold">Son Aktiviteler</h3>
                    <button onClick={clearHistory} className="text-xs text-red-400 hover:text-red-500 flex items-center gap-1"><Trash2 size={12}/> Temizle</button>
                </div>
                <div className="max-h-60 overflow-y-auto">
                    {history.length === 0 ? (
                        <div className="p-8 text-center text-sm opacity-40">Henüz kayıt yok.</div>
                    ) : (
                        [...history].reverse().slice(0,10).map((h) => (
                            <div key={h.id} className={`p-3 border-b text-sm flex justify-between items-center ${isDark ? 'border-zinc-800 hover:bg-zinc-800/50' : 'border-gray-100 hover:bg-gray-50'}`}>
                                <div className="flex items-center gap-3">
                                    <div className={`w-2 h-2 rounded-full ${h.type === 'work' ? 'bg-green-500' : 'bg-blue-500'}`}></div>
                                    <div>
                                        <div className="font-medium">{h.type === 'work' ? 'Odaklanma' : 'Mola'}</div>
                                        <div className="text-[10px] opacity-50">{h.date}</div>
                                    </div>
                                </div>
                                <div className="font-mono opacity-70">
                                    {Math.floor(h.duration / 60)} dk
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
          </div>
        )}
      </main>

      {/* --- BOTTOM NAVIGATION --- */}
      <nav className={`fixed bottom-0 left-0 w-full border-t z-50 ${isDark ? 'bg-black/80 border-zinc-900' : 'bg-white/80 border-gray-200'} backdrop-blur-lg`}>
        <div className="max-w-md mx-auto flex h-16">
            <button 
                onClick={() => setActiveTab('timer')}
                className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${activeTab === 'timer' ? (isDark ? 'text-white' : 'text-black') : 'text-gray-500'}`}
            >
                <Timer size={22} className={activeTab === 'timer' ? 'fill-current opacity-20' : ''} />
                <span className="text-[10px] font-bold tracking-wide">Zamanlayıcı</span>
            </button>
            <button 
                onClick={() => setActiveTab('profile')}
                className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${activeTab === 'profile' ? (isDark ? 'text-white' : 'text-black') : 'text-gray-500'}`}
            >
                <User size={22} className={activeTab === 'profile' ? 'fill-current opacity-20' : ''} />
                <span className="text-[10px] font-bold tracking-wide">Profil</span>
            </button>
        </div>
      </nav>

      {/* --- SETTINGS MODAL --- */}
      {showSettings && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowSettings(false)}></div>
          <div className={`relative w-full max-w-sm rounded-2xl p-6 shadow-2xl ${cardClass} animate-fade-in-up`}>
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold">Ayarlar</h3>
                <button onClick={() => setShowSettings(false)} className="p-1 rounded-full hover:bg-gray-500/10">
                    <X size={20} />
                </button>
            </div>
            
            <div className="space-y-6">
                {/* Tema Ayarı */}
                <div className="flex items-center justify-between">
                    <span className="font-medium text-sm">Görünüm</span>
                    <div className="flex bg-gray-200/20 p-1 rounded-lg">
                        <button onClick={() => setTheme('light')} className={`p-2 rounded-md transition-all ${theme === 'light' ? 'bg-white text-black shadow-sm' : 'text-gray-500'}`}><Sun size={18} /></button>
                        <button onClick={() => setTheme('dark')} className={`p-2 rounded-md transition-all ${theme === 'dark' ? 'bg-zinc-800 text-white shadow-sm' : 'text-gray-500'}`}><Moon size={18} /></button>
                    </div>
                </div>

                {/* Veri Yönetimi (Yeni Bölüm) */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider opacity-50 mb-3">Veri Yönetimi</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={handleExport}
                      className={`flex flex-col items-center justify-center gap-2 p-3 rounded-xl border transition-all ${isDark ? 'border-zinc-800 hover:bg-zinc-800' : 'border-gray-200 hover:bg-gray-50'}`}
                    >
                      <Download size={20} className="text-blue-500"/>
                      <span className="text-xs font-medium">Yedek İndir</span>
                    </button>
                    
                    <button 
                      onClick={handleImportClick}
                      className={`flex flex-col items-center justify-center gap-2 p-3 rounded-xl border transition-all ${isDark ? 'border-zinc-800 hover:bg-zinc-800' : 'border-gray-200 hover:bg-gray-50'}`}
                    >
                      <Upload size={20} className="text-green-500"/>
                      <span className="text-xs font-medium">Yedek Yükle</span>
                    </button>
                  </div>
                </div>

                {/* Bilgi Kutusu */}
                <div className={`p-4 rounded-xl text-xs leading-relaxed ${isDark ? 'bg-zinc-900 text-zinc-400' : 'bg-gray-100 text-gray-500'}`}>
                    <p className="font-bold mb-1">Flowtime Tekniği</p>
                    Bir işi bitirene kadar çalış, yorulduğunda mola ver. Verilerin tarayıcıda saklanır, "Yedek İndir" ile bilgisayarına kaydedebilirsin.
                </div>
            </div>
          </div>
        </div>
      )}
      
      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fade-in { animation: fadeIn 0.5s ease-out; }
        .animate-fade-in-up { animation: fadeInUp 0.5s ease-out; }
      `}</style>
    </div>
  );
}
