
import React, { useState, useEffect, useMemo } from 'react';
import { Video } from './types';
import { fetchCloudinaryVideos } from './cloudinaryClient';
import { suggestTags } from './geminiService';

const LOGO_URL = "https://i.top4top.io/p_3643ksmii1.jpg";

interface AdminDashboardProps {
  onClose: () => void;
  categories: string[];
  onNewVideo?: (v: Video) => void;
  onUpdateVideo?: (v: Video) => void;
  onDeleteVideo?: (id: string) => void;
  initialVideos: Video[];
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ 
  onClose, categories, onNewVideo, onUpdateVideo, onDeleteVideo, initialVideos 
}) => {
  const [passcode, setPasscode] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [videos, setVideos] = useState<Video[]>(initialVideos);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingVideo, setEditingVideo] = useState<Video | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState(categories[0] || '');

  // الحماية
  const handleAuth = () => {
    if (passcode === '506070') {
      setIsAuthenticated(true);
    } else {
      alert("رمز الحماية خاطئ. الأرواح تراقبك.");
      setPasscode('');
    }
  };

  const filteredVideos = useMemo(() => {
    return videos.filter(v => 
      v.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      v.category.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [videos, searchQuery]);

  const openUploadWidget = () => {
    const cloudinary = (window as any).cloudinary;
    if (!cloudinary) return;
    setIsUploading(true);
    cloudinary.openUploadWidget({
      cloudName: 'dlrvn33p0',
      uploadPreset: 'Good.zooo',
      folder: 'app_videos',
      tags: ['hadiqa_v4', uploadCategory],
      context: { custom: { caption: uploadTitle || "بدون عنوان" } },
      resourceType: 'video'
    }, (err: any, res: any) => {
      if (!err && res?.event === "success") {
        const newV: Video = {
          id: res.info.public_id,
          public_id: res.info.public_id,
          video_url: res.info.secure_url,
          title: uploadTitle || "فيديو جديد",
          category: uploadCategory,
          type: res.info.height > res.info.width ? 'short' : 'long',
          likes: 0, views: 0, tags: []
        };
        setVideos(p => [newV, ...p]);
        if (onNewVideo) onNewVideo(newV);
        setUploadTitle('');
        setIsUploading(false);
      } else if (res?.event === "close") setIsUploading(false);
    });
  };

  const saveEdit = (v: Video) => {
    setVideos(p => p.map(item => item.id === v.id ? v : item));
    if (onUpdateVideo) onUpdateVideo(v);
    setEditingVideo(null);
  };

  if (!isAuthenticated) {
    return (
      <div className="fixed inset-0 z-[1000] bg-black flex flex-col items-center justify-center p-6" dir="rtl">
        <img src={LOGO_URL} className="w-24 h-24 rounded-full border-4 border-red-600 mb-8 shadow-[0_0_30px_red]" />
        <h2 className="text-xl font-black text-red-600 mb-6 italic">منطقة محظورة - أدخل الرمز</h2>
        <div className="flex gap-2 mb-8">
          {[1,2,3,4,5,6].map((_, i) => (
            <div key={i} className={`w-4 h-4 rounded-full border border-red-600 ${passcode.length > i ? 'bg-red-600 shadow-[0_0_10px_red]' : 'bg-transparent'}`}></div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-4 max-w-[280px]">
          {[1,2,3,4,5,6,7,8,9,0].map(num => (
            <button key={num} onClick={() => passcode.length < 6 && setPasscode(p => p + num)} className="w-16 h-16 bg-neutral-900 rounded-2xl text-2xl font-black border border-white/5 active:bg-red-600 transition-colors">
              {num}
            </button>
          ))}
          <button onClick={() => setPasscode('')} className="w-16 h-16 bg-red-950/30 rounded-2xl text-sm font-black border border-red-600/20 text-red-500">مسح</button>
          <button onClick={handleAuth} className="col-span-2 w-full bg-red-600 rounded-2xl text-lg font-black shadow-[0_0_20px_red]">دخول</button>
        </div>
        <button onClick={onClose} className="mt-12 text-gray-500 font-bold underline">العودة للحديقة</button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[900] bg-[#050505] overflow-hidden flex flex-col" dir="rtl">
      {/* Header */}
      <div className="h-20 border-b border-red-600/20 flex items-center justify-between px-6 bg-black">
        <div className="flex items-center gap-3">
          <img src={LOGO_URL} className="w-10 h-10 rounded-full border border-red-600" />
          <h1 className="text-lg font-black text-red-600 italic">Studio الحديقة</h1>
        </div>
        <div className="flex-1 max-w-md mx-6">
          <div className="relative">
            <input 
              type="text" placeholder="بحث في المستودع..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-neutral-900 border border-white/10 rounded-xl py-2 px-10 text-sm outline-none focus:border-red-600"
            />
            <svg className="w-4 h-4 absolute right-3 top-3 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
          </div>
        </div>
        <button onClick={onClose} className="p-2 text-gray-500"><svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12"/></svg></button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 pb-40">
        {/* Upload Section */}
        <div className="bg-neutral-900/40 border border-white/5 p-6 rounded-3xl mb-8">
          <h2 className="text-sm font-black mb-4 flex items-center gap-2"><span className="w-2 h-2 bg-red-600 rounded-full"></span> رفع كابوس جديد</h2>
          <div className="flex flex-col md:flex-row gap-4">
            <input 
              type="text" placeholder="العنوان" value={uploadTitle} onChange={e => setUploadTitle(e.target.value)}
              className="flex-1 bg-black border border-white/10 rounded-xl p-3 text-sm outline-none"
            />
            <select value={uploadCategory} onChange={e => setUploadCategory(e.target.value)} className="bg-black border border-white/10 rounded-xl p-3 text-sm text-red-500">
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <button onClick={openUploadWidget} disabled={isUploading} className="bg-red-600 px-8 py-3 rounded-xl font-black text-sm active:scale-95 disabled:opacity-50">
              {isUploading ? "جاري الرفع..." : "بدء الرفع"}
            </button>
          </div>
        </div>

        {/* Video List */}
        <div className="space-y-3">
          <h2 className="text-sm font-black text-gray-500 px-2 uppercase tracking-widest">إدارة المحتوى ({filteredVideos.length})</h2>
          {filteredVideos.map(v => (
            <div key={v.id} className="bg-neutral-900 border border-white/5 p-4 rounded-2xl flex items-center justify-between group hover:border-red-600/30 transition-all">
              <div className="flex items-center gap-4">
                <div className="w-20 h-12 bg-black rounded-lg overflow-hidden border border-white/5">
                  <video src={v.video_url} className="w-full h-full object-cover opacity-50" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white line-clamp-1">{v.title}</h3>
                  <div className="flex gap-2 mt-1">
                    <span className="text-[9px] bg-red-600/10 text-red-500 px-2 py-0.5 rounded uppercase font-black">{v.category}</span>
                    <span className="text-[9px] text-gray-600 font-bold">{v.type === 'short' ? 'Short' : 'Video'}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setEditingVideo(v)} className="p-2 text-blue-500 hover:bg-blue-600/10 rounded-lg transition-all">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                </button>
                <button onClick={() => { if(window.confirm("حذف؟")) onDeleteVideo?.(v.id) }} className="p-2 text-red-500 hover:bg-red-600/10 rounded-lg transition-all">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Editor Modal */}
      {editingVideo && (
        <VideoEditor 
          video={editingVideo} 
          categories={categories}
          onClose={() => setEditingVideo(null)} 
          onSave={saveEdit} 
        />
      )}
    </div>
  );
};

const VideoEditor: React.FC<{ video: Video, categories: string[], onClose: () => void, onSave: (v: Video) => void }> = ({ video, categories, onClose, onSave }) => {
  const [v, setV] = useState<Video>({ ...video });
  const [tagInput, setTagInput] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  const handleAiTags = async () => {
    setIsAiLoading(true);
    const suggested = await suggestTags(v.title, v.category);
    setV(prev => ({ ...prev, tags: Array.from(new Set([...(prev.tags || []), ...suggested])) }));
    setIsAiLoading(false);
  };

  return (
    <div className="fixed inset-0 z-[1000] bg-black/95 backdrop-blur-xl p-6 flex flex-col" dir="rtl">
      <div className="flex items-center justify-between mb-8 border-b border-white/10 pb-4">
        <h2 className="text-xl font-black italic text-red-600">تفاصيل الفيديو</h2>
        <button onClick={onClose} className="p-2 text-gray-500"><svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12"/></svg></button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-8 max-w-2xl mx-auto w-full">
        <div className="aspect-video bg-black rounded-3xl overflow-hidden border border-white/10">
          <video src={v.video_url} controls className="w-full h-full object-contain" />
        </div>

        <div className="space-y-4">
          <label className="text-xs font-black text-gray-500 uppercase">عنوان الكابوس</label>
          <input 
            type="text" value={v.title} onChange={e => setV({...v, title: e.target.value})}
            className="w-full bg-neutral-900 border border-white/5 rounded-2xl p-4 text-white font-bold outline-none focus:border-red-600"
          />
        </div>

        <div className="space-y-4">
          <label className="text-xs font-black text-gray-500 uppercase">التصنيف</label>
          <select value={v.category} onChange={e => setV({...v, category: e.target.value})} className="w-full bg-neutral-900 border border-white/5 rounded-2xl p-4 text-red-500 font-bold outline-none">
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-xs font-black text-gray-500 uppercase">الأوسمة (Tags)</label>
            <button onClick={handleAiTags} disabled={isAiLoading} className="text-[10px] bg-red-600/10 text-red-500 border border-red-600/20 px-3 py-1 rounded-full font-black active:scale-95 flex items-center gap-1">
              {isAiLoading ? 'جاري الاستحضار...' : '✨ اقتراح بالذكاء الاصطناعي'}
            </button>
          </div>
          <div className="flex flex-wrap gap-2 p-4 bg-neutral-900 rounded-2xl border border-white/5">
            {v.tags?.map((tag, i) => (
              <span key={i} className="bg-red-600 text-white text-[10px] font-bold px-3 py-1 rounded-full flex items-center gap-2">
                #{tag}
                <button onClick={() => setV({...v, tags: v.tags?.filter((_,idx)=>idx!==i)})} className="hover:text-black">×</button>
              </span>
            ))}
            <input 
              type="text" placeholder="أضف وسم..." value={tagInput}
              onChange={e => setTagInput(e.target.value)}
              onKeyDown={e => { if(e.key === 'Enter' && tagInput) { setV({...v, tags: [...(v.tags||[]), tagInput.replace('#','') ]}); setTagInput(''); } }}
              className="bg-transparent border-none outline-none text-sm text-gray-300 min-w-[100px]"
            />
          </div>
        </div>

        <button onClick={() => onSave(v)} className="w-full bg-red-600 py-5 rounded-3xl font-black text-white shadow-[0_0_30px_red] active:scale-95 transition-all text-lg mb-20">
          حفظ التغييرات
        </button>
      </div>
    </div>
  );
};

export default AdminDashboard;
