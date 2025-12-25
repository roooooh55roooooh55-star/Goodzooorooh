import React, { useState, useEffect, useCallback, useMemo, Suspense, lazy } from 'react';
import { Video, AppView, UserInteractions } from './types.ts';
import { fetchCloudinaryVideos } from './cloudinaryClient.ts';
import AppBar from './AppBar.tsx';
import MainContent from './MainContent.tsx';

// تحميل الصفحات والأغطية بشكل متأخر لزيادة السرعة
const ShortsPlayerOverlay = lazy(() => import('./ShortsPlayerOverlay.tsx'));
const LongPlayerOverlay = lazy(() => import('./LongPlayerOverlay.tsx'));
const AdminDashboard = lazy(() => import('./AdminDashboard.tsx'));
const AIOracle = lazy(() => import('./AIOracle.tsx'));
const TrendPage = lazy(() => import('./TrendPage.tsx'));
const SavedPage = lazy(() => import('./SavedPage.tsx'));
const UnwatchedPage = lazy(() => import('./UnwatchedPage.tsx'));
const PrivacyPage = lazy(() => import('./PrivacyPage.tsx'));
const HiddenVideosPage = lazy(() => import('./HiddenVideosPage.tsx'));

const DEFAULT_CATEGORIES = ['رعب حقيقي', 'قصص رعب', 'غموض', 'ما وراء الطبيعة', 'أرشيف المطور'];

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>(AppView.HOME);
  const [rawVideos, setRawVideos] = useState<Video[]>([]); 
  const [loading, setLoading] = useState(true);
  const [selectedShort, setSelectedShort] = useState<{ video: Video, list: Video[] } | null>(null);
  const [selectedLong, setSelectedLong] = useState<{ video: Video, list: Video[] } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [deletedByAdmin, setDeletedByAdmin] = useState<string[]>(() => {
    const saved = localStorage.getItem('al-hadiqa-deleted-ids');
    return saved ? JSON.parse(saved) : [];
  });

  const categories = useMemo(() => DEFAULT_CATEGORIES, []);

  const [interactions, setInteractions] = useState<UserInteractions>(() => {
    try {
      const saved = localStorage.getItem('al-hadiqa-interactions');
      return saved ? JSON.parse(saved) : { likedIds: [], dislikedIds: [], savedIds: [], watchHistory: [] };
    } catch (e) {
      return { likedIds: [], dislikedIds: [], savedIds: [], watchHistory: [] };
    }
  });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchCloudinaryVideos();
      const filtered = data.filter(v => !deletedByAdmin.includes(v.id || v.video_url));
      setRawVideos(filtered);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [deletedByAdmin]);

  useEffect(() => { loadData(); }, [loadData]);
  useEffect(() => { localStorage.setItem('al-hadiqa-interactions', JSON.stringify(interactions)); }, [interactions]);

  const updateWatchHistory = useCallback((id: string, progress: number) => {
    setInteractions(prev => {
      const history = [...prev.watchHistory];
      const index = history.findIndex(h => h.id === id);
      if (index > -1) { if (progress > history[index].progress) history[index].progress = progress; }
      else { history.push({ id, progress }); }
      return { ...prev, watchHistory: history };
    });
  }, []);

  const searchResults = useMemo(() => {
    if (!searchQuery) return [];
    return rawVideos.filter(v => 
      v.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      v.tags?.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()))
    ).slice(0, 8);
  }, [rawVideos, searchQuery]);

  const renderContent = () => {
    if (currentView === AppView.ADMIN) {
      return (
        <Suspense fallback={<div className="flex h-screen items-center justify-center text-red-600 animate-pulse">جاري التحقق...</div>}>
          <AdminDashboard 
            onClose={() => setCurrentView(AppView.HOME)} 
            categories={categories}
            initialVideos={rawVideos}
            onNewVideo={(v) => { setRawVideos(p => [v, ...p]); showToast("تم الرفع بنجاح"); }}
            onUpdateVideo={(v) => { setRawVideos(p => p.map(x => x.id === v.id ? v : x)); showToast("تم التحديث"); }}
            onDeleteVideo={(id) => {
              setDeletedByAdmin(p => { const next = [...p, id]; localStorage.setItem('al-hadiqa-deleted-ids', JSON.stringify(next)); return next; });
              setRawVideos(v => v.filter(x => x.id !== id));
            }}
          />
        </Suspense>
      );
    }

    return (
      <Suspense fallback={<div className="flex h-screen items-center justify-center text-red-600 animate-pulse">جاري الاستحضار...</div>}>
        {(() => {
          switch (currentView) {
            case AppView.TREND: return <TrendPage onPlayShort={(v, l) => setSelectedShort({video:v, list:l})} onPlayLong={(v) => setSelectedLong({video:v, list:rawVideos})} excludedIds={interactions.dislikedIds} />;
            case AppView.LIKES: return <SavedPage title="الإعجابات" savedIds={interactions.likedIds} allVideos={rawVideos} onPlayShort={(v, l) => setSelectedShort({video:v, list:l})} onPlayLong={(v) => setSelectedLong({video:v, list:rawVideos})} />;
            case AppView.SAVED: return <SavedPage title="المحفوظات" savedIds={interactions.savedIds} allVideos={rawVideos} onPlayShort={(v, l) => setSelectedShort({video:v, list:l})} onPlayLong={(v) => setSelectedLong({video:v, list:rawVideos})} />;
            case AppView.UNWATCHED: return <UnwatchedPage watchHistory={interactions.watchHistory} allVideos={rawVideos} onPlayShort={(v, l) => setSelectedShort({video:v, list:l})} onPlayLong={(v) => setSelectedLong({video:v, list:rawVideos})} />;
            case AppView.PRIVACY: return <PrivacyPage onOpenAdmin={() => setCurrentView(AppView.ADMIN)} />;
            case AppView.HIDDEN: return <HiddenVideosPage interactions={interactions} allVideos={rawVideos} onRestore={(id) => setInteractions(p => ({...p, dislikedIds: p.dislikedIds.filter(x => x !== id)}))} onPlayShort={(v, l) => setSelectedShort({video:v, list:l})} onPlayLong={(v) => setSelectedLong({video:v, list:rawVideos})} />;
            default:
              return (
                <MainContent 
                  videos={rawVideos} categoriesList={categories} interactions={interactions}
                  onPlayShort={(v, l) => setSelectedShort({video:v, list:l})}
                  onPlayLong={(v, l) => setSelectedLong({video:v, list:l})}
                  onResetHistory={loadData} loading={loading} onShowToast={showToast}
                />
              );
          }
        })()}
      </Suspense>
    );
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white fade-in">
      <AppBar 
        onViewChange={setCurrentView} 
        onRefresh={loadData} 
        currentView={currentView} 
        onSearchToggle={() => setIsSearchOpen(true)}
      />
      
      <main className="pt-24">{renderContent()}</main>

      {isSearchOpen && (
        <div className="fixed inset-0 z-[1200] bg-black/98 backdrop-blur-3xl flex flex-col p-6 animate-in fade-in zoom-in duration-300">
           <div className="flex items-center gap-4 mb-8">
              <input 
                type="text" autoFocus placeholder="ابحث ذكياً عن كابوس..." 
                value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-white text-sm outline-none focus:border-red-600"
              />
              <button onClick={() => { setIsSearchOpen(false); setSearchQuery(''); }} className="text-red-600 font-black">إغلاق</button>
           </div>
           <div className="flex-grow overflow-y-auto space-y-4">
              {searchResults.length > 0 ? searchResults.map(v => (
                <div key={v.id} onClick={() => { v.type === 'short' ? setSelectedShort({video:v, list:rawVideos}) : setSelectedLong({video:v, list:rawVideos}); setIsSearchOpen(false); }} className="flex items-center gap-4 bg-white/5 p-4 rounded-3xl active:bg-red-600/20 transition-all border border-transparent hover:border-red-600/20">
                   <div className="w-16 h-16 rounded-2xl overflow-hidden bg-black shrink-0 border border-white/10">
                      <video src={v.video_url} className="w-full h-full object-cover opacity-60" />
                   </div>
                   <div>
                     <p className="text-sm font-bold text-white line-clamp-1">{v.title}</p>
                     <p className="text-[10px] text-red-500 font-black uppercase mt-1">#{v.category}</p>
                   </div>
                </div>
              )) : <div className="text-center py-20 text-gray-500">لا توجد أرواح تطابق بحثك...</div>}
           </div>
        </div>
      )}

      <Suspense fallback={null}><AIOracle /></Suspense>
      
      {toast && <div className="fixed top-12 left-1/2 -translate-x-1/2 z-[1100] bg-red-600 px-6 py-2 rounded-full font-bold shadow-lg shadow-red-600/40 text-xs">{toast}</div>}
      
      {selectedShort && (
        <Suspense fallback={null}>
          <ShortsPlayerOverlay initialVideo={selectedShort.video} videoList={selectedShort.list} interactions={interactions} onClose={() => setSelectedShort(null)} onLike={(id) => setInteractions(p => ({...p, likedIds: Array.from(new Set([...p.likedIds, id]))}))} onDislike={() => {}} onSave={() => {}} onProgress={updateWatchHistory} />
        </Suspense>
      )}
      
      {selectedLong && (
        <Suspense fallback={null}>
          <LongPlayerOverlay video={selectedLong.video} allLongVideos={selectedLong.list} onClose={() => setSelectedLong(null)} onLike={() => {}} onDislike={() => {}} onSave={() => {}} onSwitchVideo={(v) => setSelectedLong({video:v, list:selectedLong.list})} isLiked={false} isDisliked={false} isSaved={false} onProgress={(p) => updateWatchHistory(selectedLong.video.id, p)} />
        </Suspense>
      )}
    </div>
  );
};

export default App;