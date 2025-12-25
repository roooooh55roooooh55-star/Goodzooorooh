
import React, { useMemo, useState, useRef, useCallback, useEffect } from 'react';
import { Video, UserInteractions } from './types.ts';

const LOGO_URL = "https://i.top4top.io/p_3643ksmii1.jpg";

export const getDeterministicStats = (url: string) => {
  let hash = 0;
  if (!url) return { likes: 0, views: 0 };
  for (let i = 0; i < url.length; i++) hash = url.charCodeAt(i) + ((hash << 5) - hash);
  const viewsSeed = (Math.abs(hash % 85) + 10) * 1000 + (Math.abs(hash % 900) * 10);
  const likesSeed = (Math.abs(hash % 8) + 1) * 1000 + (Math.abs(hash % 800) * 5);
  return { likes: likesSeed, views: viewsSeed };
};

export const formatBigNumber = (num: number) => {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
};

const VideoCardThumbnail: React.FC<{ video: Video, isShort?: boolean }> = ({ video, isShort }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        v.play().catch(() => {});
      } else {
        v.pause();
      }
    }, { threshold: 0.1 });
    
    observer.observe(v);
    return () => observer.disconnect();
  }, [video.video_url]);

  return (
    <div className="w-full h-full relative bg-neutral-900 overflow-hidden">
      {/* عرض البوستر كخلفية لضمان عدم وجود شاشة سوداء أبداً */}
      {video.poster_url && (
        <img 
          src={video.poster_url} 
          alt="" 
          className="absolute inset-0 w-full h-full object-cover blur-sm opacity-50 pointer-events-none"
        />
      )}
      <video 
        ref={videoRef}
        src={video.video_url} 
        poster={video.poster_url}
        muted loop playsInline 
        preload="metadata"
        className={`relative z-10 w-full h-full object-cover opacity-60 hover:opacity-100 transition-opacity duration-500`}
      />
    </div>
  );
};

interface MainContentProps {
  videos: Video[];
  categoriesList: string[];
  interactions: UserInteractions;
  onPlayShort: (v: Video, list: Video[]) => void;
  onPlayLong: (v: Video, list: Video[]) => void;
  onResetHistory: () => void;
  loading: boolean;
  onShowToast?: (msg: string) => void;
}

const MainContent: React.FC<MainContentProps> = ({ 
  videos, interactions, onPlayShort, onPlayLong, onResetHistory, loading, onShowToast
}) => {
  const [refreshing, setRefreshing] = useState(false);

  const filteredVideos = useMemo(() => {
    const excludedIds = [...interactions.dislikedIds, ...interactions.likedIds];
    return videos.filter(v => !excludedIds.includes(v.id || v.video_url));
  }, [videos, interactions.dislikedIds, interactions.likedIds]);

  const shorts = useMemo(() => filteredVideos.filter(v => v.type === 'short'), [filteredVideos]);
  const longs = useMemo(() => filteredVideos.filter(v => v.type === 'long'), [filteredVideos]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    onResetHistory();
    onShowToast?.("استكشاف كوابيس جديدة...");
    setTimeout(() => setRefreshing(false), 800);
  }, [onResetHistory, onShowToast]);

  return (
    <div className="flex flex-col gap-6 pb-40 pt-1 px-4 max-w-lg mx-auto" dir="rtl">
      {refreshing && <div className="fixed top-0 left-0 w-full h-1 bg-red-600 animate-pulse z-[2000]"></div>}

      <section className="flex items-center justify-between pb-4 border-b border-white/5">
        <div className="flex items-center gap-3" onClick={handleRefresh}>
          <img src={LOGO_URL} className="w-10 h-10 rounded-full border border-red-600 shadow-lg" />
          <h1 className="text-lg font-black italic text-red-600">الحديقة المرعبة</h1>
        </div>
        {loading && <div className="w-4 h-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin"></div>}
      </section>

      {/* Shorts Grid */}
      <section>
        <h2 className="text-xs font-black text-gray-500 mb-3 pr-2 border-r-2 border-red-600">كوابيس خاطفة</h2>
        <div className="grid grid-cols-2 gap-3">
          {shorts.slice(0, 4).map(v => (
            <div key={v.id} onClick={() => onPlayShort(v, shorts)} className="aspect-[9/16] rounded-2xl overflow-hidden border border-white/5 bg-neutral-900 active:scale-95 transition-all relative">
              <VideoCardThumbnail video={v} isShort />
              <div className="absolute bottom-2 right-2 left-2 z-20">
                <p className="text-white text-[9px] font-black line-clamp-1 drop-shadow-lg">{v.title}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Long Videos */}
      <section className="space-y-4 pt-4 border-t border-white/5">
        <h2 className="text-xs font-black text-gray-500 pr-2 border-r-2 border-red-600">الأفلام الكاملة</h2>
        <div className="flex flex-col gap-6">
          {longs.slice(0, 8).map(video => (
            <div key={video.id} onClick={() => onPlayLong(video, longs)} className="relative aspect-video rounded-3xl overflow-hidden border border-white/5 bg-black active:scale-95 transition-all shadow-xl">
              <VideoCardThumbnail video={video} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent z-10"></div>
              <div className="absolute bottom-4 right-4 left-4 z-20">
                <span className="text-[7px] text-red-500 font-black uppercase bg-black/40 px-2 py-0.5 rounded border border-red-600/20 mb-1 inline-block">{video.category}</span>
                <h3 className="text-white font-black text-sm leading-tight">{video.title}</h3>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default MainContent;
