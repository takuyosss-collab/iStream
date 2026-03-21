import { useState, useEffect, useRef, ReactNode, ChangeEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types ---
interface User {
  id: string;
  username: string;
}

// --- API Service ---
const api = {
  async login(username: string): Promise<User> {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username })
    });
    if (!res.ok) {
        throw res;
    }
    return res.json();
  },
  async getData(userId: string) {
    const res = await fetch(`/api/data/${userId}`);
    return res.json();
  },
  async postData(userId: string, collection: string, data: any) {
    const res = await fetch(`/api/data/${userId}/${collection}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data })
    });
    return res.json();
  },
  async updateData(userId: string, collection: string, id: string, data: any) {
    const res = await fetch(`/api/data/${userId}/${collection}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data })
    });
    return res.json();
  },
  async deleteData(userId: string, collection: string, id: string) {
    const res = await fetch(`/api/data/${userId}/${collection}/${id}`, {
      method: 'DELETE'
    });
    return res.json();
  }
};

// --- Components ---

const ErrorBoundary = ({ children }: { children: ReactNode }) => {
  const [hasError, setHasError] = useState(false);
  const [errorInfo, setErrorInfo] = useState<string>("");

  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      if (event.error?.message?.startsWith('{')) {
        setHasError(true);
        setErrorInfo(event.error.message);
      }
    };
    window.addEventListener('error', handleError);
    return () => window.removeEventListener('error', handleError);
  }, []);

  if (hasError) {
    return (
      <div className="p-6 bg-error/10 text-error rounded-lg m-4">
        <h2 className="font-bold mb-2">出错了</h2>
        <p className="text-sm opacity-80">请检查网络连接或权限设置。</p>
        <details className="mt-2 text-xs opacity-50">
          <summary>错误详情</summary>
          <pre className="whitespace-pre-wrap mt-1">{errorInfo}</pre>
        </details>
        <button 
          onClick={() => window.location.reload()} 
          className="mt-4 px-4 py-2 bg-error text-white rounded-full text-sm"
        >
          重试
        </button>
      </div>
    );
  }
  return <>{children}</>;
};

const TimerModal = ({ isOpen, onClose, title, initialMinutes }: { isOpen: boolean, onClose: () => void, title: string, initialMinutes: number }) => {
  const [timeLeft, setTimeLeft] = useState(initialMinutes * 60);
  const [isActive, setIsActive] = useState(false);
  const timerRef = useRef<any>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeLeft(initialMinutes * 60);
      setIsActive(false);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isOpen, initialMinutes]);

  useEffect(() => {
    if (isActive && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setIsActive(false);
            if (timerRef.current) clearInterval(timerRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/40 backdrop-blur-sm">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-surface w-full max-w-sm rounded-[2.5rem] p-8 text-center space-y-6 shadow-2xl"
      >
        <h3 className="text-xl font-bold text-primary">{title}</h3>
        <div className="text-6xl font-headline font-bold text-on-surface py-8">
          {formatTime(timeLeft)}
        </div>
        <div className="flex gap-4">
          <button 
            onClick={() => setIsActive(!isActive)}
            className={`flex-1 py-4 rounded-full font-bold transition-all ${isActive ? 'bg-surface-container-high text-on-surface' : 'soul-gradient text-on-primary'}`}
          >
            {isActive ? '暂停' : '开始'}
          </button>
          <button 
            onClick={onClose}
            className="flex-1 py-4 rounded-full bg-surface-container-lowest text-secondary font-bold"
          >
            结束
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const Icon = ({ name, className = "", fill = false }: { name: string, className?: string, fill?: boolean }) => (
  <span 
    className={`material-symbols-outlined ${className}`} 
    style={{ fontVariationSettings: `'FILL' ${fill ? 1 : 0}, 'wght' 400, 'GRAD' 0, 'opsz' 24` }}
  >
    {name}
  </span>
);

const BottomNav = ({ activeTab, setActiveTab }: { activeTab: string, setActiveTab: (tab: string) => void }) => {
  const tabs = [
    { id: 'safe', label: '安全空间', icon: 'shield_with_heart' },
    { id: 'mindful', label: '正念觉察', icon: 'self_improvement' },
    { id: 'joy', label: '小确幸', icon: 'auto_awesome' },
    { id: 'anchor', label: '生活锚点', icon: 'anchor' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 w-full flex justify-around items-center px-4 pb-6 pt-3 bg-surface/80 backdrop-blur-2xl rounded-t-[3rem] z-50 shadow-[0_-10px_40px_-5px_rgba(49,51,47,0.05)]">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => setActiveTab(tab.id)}
          className={`flex flex-col items-center justify-center px-4 py-1.5 transition-all duration-300 rounded-2xl ${
            activeTab === tab.id 
              ? 'bg-primary/10 text-primary scale-110 animate-bounce-slow' 
              : 'text-secondary hover:bg-primary/5'
          }`}
        >
          <Icon name={tab.icon} fill={activeTab === tab.id} className="mb-1" />
          <span className="font-label text-[10px] font-medium tracking-wide uppercase">{tab.label}</span>
        </button>
      ))}
    </nav>
  );
};

const Header = ({ onLogout }: { onLogout: () => void }) => (
  <header className="fixed top-0 left-0 right-0 z-50 bg-surface/80 backdrop-blur-xl flex items-center justify-between px-6 h-16 w-full shadow-[0_10px_40px_-5px_rgba(49,51,47,0.05)]">
    <div className="flex items-center gap-2">
      <Icon name="spa" className="text-primary" />
      <h1 className="font-headline text-2xl font-bold tracking-tight text-primary">心漫流 iStream</h1>
    </div>
    <div className="flex items-center gap-2">
      <button className="w-10 h-10 flex items-center justify-center rounded-full bg-surface-container hover:opacity-80 transition-opacity">
        <Icon name="search" className="text-on-surface-variant" />
      </button>
      <button 
        onClick={onLogout}
        className="w-10 h-10 flex items-center justify-center rounded-full bg-surface-container hover:opacity-80 transition-opacity"
      >
        <Icon name="logout" className="text-on-surface-variant" />
      </button>
    </div>
  </header>
);

// --- Sections ---

const SafeSpace = () => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -20 }}
    className="space-y-8"
  >
    <section>
      <h2 className="text-4xl font-headline font-bold text-on-background leading-tight mb-4">
        在这里，<br/>找回你的节奏。
      </h2>
      <div className="bg-primary-container/30 p-6 rounded-lg cloud-shadow flex items-center gap-4">
        <div className="w-16 h-16 rounded-full soul-gradient flex items-center justify-center text-on-primary">
          <Icon name="shield_with_heart" fill className="text-3xl" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-on-primary-container">安全空间</h3>
          <p className="text-sm text-on-surface-variant leading-relaxed">5-4-3-2-1 情绪救急</p>
        </div>
      </div>
    </section>

    <div className="space-y-6">
      {[
        { num: 5, title: '看见', sub: 'See', color: 'bg-primary-fixed', text: '环顾四周，在你的环境中找寻 <span class="text-primary font-bold">5件</span> 你能看见的事物。比如一盆植物、窗外的云、或是地板上的纹理。', tags: ['柔和的色彩', '自然的光线'] },
        { num: 4, title: '触摸', sub: 'Touch', color: 'bg-secondary-fixed', text: '感受身体与外界的接触，找到 <span class="text-secondary font-bold">4种</span> 你能触碰的感觉。衣服的质地、椅子的支撑感、或是双脚踩在地面的踏实。', image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDyqIemL1iLiTT28z-NNlSLFF0U6o3q2LB4pzXLaKR0_XtEf9RBm4XIW8TXlV5HTHaCrznSWckuBxwnIKMhGFP9U3_xz_MFP0yeUW-djwV41NrO9w8ietVzUD4DvG8nTulvGr1MxPS4O7tNaeMLkkd8ePz0_zxsxjVMngOSI_lefwxaCbInRap7E8yW2jebJX1nJHf7Aumum1-NYbPyf3LPVO31f5K0DcZyP2HURyKpEw-ImgMCzPvnKdBF4MAFI4YJZlclKLB1mSS8' },
        { num: 3, title: '听见', sub: 'Hear', color: 'bg-tertiary-fixed', text: '闭上眼（如果感觉安全的话），辨识出 <span class="text-tertiary font-bold">3种</span> 细微的声音。远处的车流、空调的嗡鸣、或是你自己的呼吸声。', audio: true },
        { num: 2, title: '闻到', sub: 'Smell', color: 'bg-primary-fixed', text: '留意空气中的气味，找到 <span class="text-primary font-bold">2种</span> 味道。也许是咖啡的余温，或是雨后泥土的清香。' },
        { num: 1, title: '尝到', sub: 'Taste', color: 'soul-gradient text-white', text: '找到 <span class="text-primary font-bold">1种</span> 此时此刻你口中的味道。或者简单地吞咽一下，感受嗓喉的湿润。', highlight: true },
      ].map((step, i) => (
        <div key={i} className={`bg-surface-container-lowest p-8 rounded-lg cloud-shadow relative overflow-hidden group ${step.highlight ? 'border-2 border-primary/10' : ''}`}>
          <div className="flex items-start gap-6">
            <div className={`flex-shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center font-headline font-extrabold text-2xl ${step.color}`}>
              {step.num}
            </div>
            <div className="space-y-2 w-full">
              <h4 className="text-xl font-bold text-on-background flex items-center gap-2">
                {step.title} <span className="text-sm font-normal text-on-surface-variant">{step.sub}</span>
              </h4>
              <p className="text-on-surface-variant leading-relaxed" dangerouslySetInnerHTML={{ __html: step.text }} />
              
              {step.tags && (
                <div className="flex gap-2 pt-2">
                  {step.tags.map(tag => <span key={tag} className="px-3 py-1 bg-surface-container-low rounded-full text-xs text-on-surface-variant">{tag}</span>)}
                </div>
              )}

              {step.image && (
                <div className="mt-4 aspect-[2/1] rounded-lg overflow-hidden relative">
                  <img src={step.image} alt="texture" className="w-full h-full object-cover opacity-60" referrerPolicy="no-referrer" />
                  <div className="absolute inset-0 bg-gradient-to-t from-surface-container-lowest via-transparent to-transparent"></div>
                </div>
              )}

              {step.audio && (
                <div className="flex items-center gap-3 p-4 bg-tertiary-container/20 rounded-lg">
                  <Icon name="waves" className="text-tertiary animate-pulse" />
                  <div className="h-1 flex-1 bg-tertiary-fixed-dim rounded-full overflow-hidden">
                    <div className="h-full bg-tertiary w-1/3 rounded-full"></div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>

    <section className="mt-12 text-center pb-8">
      <button className="w-48 h-48 rounded-full soul-gradient text-on-primary font-bold cloud-shadow active:scale-95 transition-all flex flex-col items-center justify-center gap-2 mx-auto animate-breath border-4 border-white/20">
        <Icon name="auto_awesome" className="text-4xl" />
        <span className="text-lg leading-tight px-6">深呼吸，<br/>回到当下</span>
      </button>
      <p className="mt-4 text-xs text-outline-variant uppercase tracking-widest font-label">Peter Levine somatic experiencing technique</p>
    </section>
  </motion.div>
);

const MindfulAwareness = ({ user }: { user: User | null }) => {
  const [activeTimer, setActiveTimer] = useState<{ title: string, mins: number } | null>(null);

  const practices = [
    { title: '身体扫描引导', desc: '通过系统地观察身体各个部位的感觉，培养非评判性的觉察。帮助你建立身心连接，缓解深层压力。', time: 45, icon: 'accessibility_new', color: 'text-primary', bgColor: 'bg-primary-fixed' },
    { title: '正念呼吸练习', desc: '锚定你的呼吸，回到当下。适合任何时间的碎片化静心。', time: 10, icon: 'air', iconColor: 'text-blue-400', bgColor: 'bg-blue-50' },
    { title: '正念瑜伽拉伸', desc: '将觉察带入轻缓的动作中，释放积压在肌肉中的紧张。', time: 20, icon: 'self_improvement', iconColor: 'text-orange-400', bgColor: 'bg-orange-50' },
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-8"
    >
      <section>
        <h2 className="font-headline text-3xl font-bold text-on-surface mb-2 tracking-tight">
          在这里，<br/>找回你的节奏。
        </h2>
        <p className="text-on-surface-variant text-lg">正念减压（MBSR）引导练习</p>
      </section>

      {/* Main Practice */}
      <div className="relative overflow-hidden rounded-lg bg-surface-container-lowest p-8 mb-8 cloud-shadow group cursor-pointer">
        <div className="absolute top-0 right-0 w-32 h-32 soul-gradient opacity-10 rounded-bl-full transform translate-x-8 -translate-y-8"></div>
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-full bg-primary-fixed flex items-center justify-center">
              <Icon name={practices[0].icon} className="text-primary" />
            </div>
          </div>
          <h3 className="text-2xl font-bold mb-3 text-on-surface">{practices[0].title}</h3>
          <p className="text-on-surface-variant mb-6 leading-relaxed">{practices[0].desc}</p>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4 text-sm text-secondary font-medium">
              <span className="flex items-center gap-1 bg-surface-container-high px-2 py-1 rounded-md border border-outline-variant/30 cursor-pointer">
                <Icon name="schedule" className="text-lg" /> {practices[0].time} min
              </span>
              <span className="flex items-center gap-1">
                <Icon name="signal_cellular_alt" className="text-lg" /> 入门级
              </span>
            </div>
            <button 
              onClick={() => setActiveTimer({ title: practices[0].title, mins: practices[0].time })}
              className="soul-gradient text-on-primary px-6 py-3 rounded-full font-bold flex items-center gap-2 hover:opacity-90 transition-all active:scale-95"
            >
              开始练习 <Icon name="play_arrow" fill />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {practices.slice(1).map((item, i) => (
          <div key={i} className="bg-surface-container-lowest p-6 rounded-lg cloud-shadow flex flex-col justify-between min-h-[220px]">
            <div>
              <div className={`w-10 h-10 rounded-full ${item.bgColor} flex items-center justify-center mb-4`}>
                <Icon name={item.icon} className={item.iconColor} />
              </div>
              <h4 className="text-xl font-bold mb-2">{item.title}</h4>
              <p className="text-on-surface-variant text-sm leading-relaxed">{item.desc}</p>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs font-bold text-outline uppercase tracking-widest">{item.time} 分钟</span>
              <button 
                onClick={() => setActiveTimer({ title: item.title, mins: item.time })}
                className="w-10 h-10 rounded-full bg-primary-container text-primary flex items-center justify-center active:scale-90 transition-transform"
              >
                <Icon name="play_arrow" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <TimerModal 
        isOpen={!!activeTimer} 
        onClose={() => setActiveTimer(null)} 
        title={activeTimer?.title || ''} 
        initialMinutes={activeTimer?.mins || 0} 
      />

      <div className="rounded-lg overflow-hidden h-48 relative mb-8 cloud-shadow">
        <img 
          className="w-full h-full object-cover" 
          src="https://lh3.googleusercontent.com/aida-public/AB6AXuDi4cd7mrJJaWaxemHf4MQQXAPFL42-FGNgQgJjm3nU5_yN4xe6wHhGE3fSwskrk7hIdIJ9mOtiJG9UmToMYTPYvJLReRGPrNnb76XCRDYLizl3sndnfMYp553fEfzGvkuBkrKmQLaqhCDfLo104gzp8fH4GfdHEkJRFp8UBAl9-7TL2IemlJoLnKC4pOVAhBC4f5VxTcoACSxuDlyAuu4GYZlSS7Dpi7P1mNOw2HDSuq9kAFpmn7hkuIQ1LJj9tDFQ1uKxpWMgmHL_" 
          alt="Zen garden"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent flex items-end p-6">
          <p className="text-white font-bold italic">“觉察不仅仅是关注，它是带着慈悲的同在。”</p>
        </div>
      </div>
    </motion.div>
  );
};

const SmallJoys = ({ user }: { user: User }) => {
  const [streak, setStreak] = useState(0);
  const [gratitude, setGratitude] = useState(['', '', '']);
  const [moments, setMoments] = useState<any[]>([]);
  const [mindFlows, setMindFlows] = useState<any[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [historyType, setHistoryType] = useState<'gratitude' | 'moment' | 'mindFlow'>('gratitude');
  const [historyData, setHistoryData] = useState<any[]>([]);
  const [showMindFlowModal, setShowMindFlowModal] = useState(false);
  const [mindFlowText, setMindFlowText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchData = async () => {
    if (!user) return;
    const data = await api.getData(user.id);
    
    // Streak logic (simplified for local)
    setStreak(data.streak || 0);
    
    // Gratitude logic
    const latestGratitude = data.gratitudes.find((g: any) => !g.archived);
    if (latestGratitude) {
      const createdAt = new Date(latestGratitude.createdAt);
      const now = new Date();
      const diffHours = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);
      if (diffHours >= 24) {
        setGratitude(['', '', '']);
      } else {
        setGratitude(latestGratitude.items);
      }
    } else {
      setGratitude(['', '', '']);
    }

    setMindFlows(data.mindFlow.slice(-2).reverse());
    setMoments(data.moments.slice(-5).reverse());
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const handleCheckIn = async () => {
    const data = await api.getData(user.id);
    const newStreak = (data.streak || 0) + 1;
    await api.postData(user.id, 'streak', newStreak); // Note: server needs to handle this or I should use a generic endpoint
    setStreak(newStreak);
  };

  const updateGratitude = async (index: number, value: string) => {
    const newGratitude = [...gratitude];
    newGratitude[index] = value;
    setGratitude(newGratitude);

    const data = await api.getData(user.id);
    const latestGratitude = data.gratitudes.find((g: any) => !g.archived);
    
    if (!latestGratitude) {
      await api.postData(user.id, 'gratitudes', { items: newGratitude, archived: false });
    } else {
      await api.updateData(user.id, 'gratitudes', latestGratitude.id, { items: newGratitude });
    }
  };

  const handleUploadMoment = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      await api.postData(user.id, 'moments', { imageUrl: reader.result as string });
      fetchData();
    };
    reader.readAsDataURL(file);
  };

  const handleAddMindFlow = async () => {
    if (!mindFlowText.trim()) return;
    await api.postData(user.id, 'mindFlow', {
      text: mindFlowText,
      icon: 'sentiment_satisfied',
      color: 'text-primary'
    });
    setMindFlowText('');
    setShowMindFlowModal(false);
    fetchData();
  };

  const fetchHistory = async (type: 'gratitude' | 'moment' | 'mindFlow') => {
    setHistoryType(type);
    const data = await api.getData(user.id);
    const collection = type === 'gratitude' ? 'gratitudes' : type === 'moment' ? 'moments' : 'mindFlow';
    setHistoryData([...data[collection]].reverse());
    setShowHistory(true);
  };

  const handleDelete = async (collection: string, id: string) => {
    await api.deleteData(user.id, collection, id);
    fetchData();
    if (showHistory) {
      const data = await api.getData(user.id);
      const col = historyType === 'gratitude' ? 'gratitudes' : historyType === 'moment' ? 'moments' : 'mindFlow';
      setHistoryData([...data[col]].reverse());
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-8"
    >
      <section>
        <h2 className="text-4xl font-bold text-on-surface leading-tight tracking-tight">
          在这里，<br/>找回你的节奏。
        </h2>
      </section>

      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2 p-6 bg-surface-container-lowest rounded-lg cloud-shadow space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-primary-fixed flex items-center justify-center">
                <Icon name="flare" className="text-primary" />
              </div>
              <div>
                <h3 className="text-lg font-bold">每日三件好事</h3>
                <p className="text-xs text-on-surface-variant">Three Good Things</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-primary text-sm font-bold">已坚持 {streak} 天</span>
              <button 
                onClick={handleCheckIn}
                className="flex items-center gap-1 px-3 py-1.5 bg-primary/10 text-primary rounded-full hover:bg-primary/20 transition-colors active:scale-95"
              >
                <Icon name="check_circle" className="text-sm font-bold" />
                <span className="text-xs font-bold">打卡</span>
              </button>
            </div>
          </div>
          <div className="space-y-3 pt-2">
            {gratitude.map((text, i) => (
              <div key={i} className="flex items-center gap-3 p-4 bg-surface-container-low rounded-lg group hover:bg-primary-container/30 transition-colors cursor-pointer relative">
                <span className="text-secondary font-bold text-lg">0{i+1}</span>
                <input 
                  className="bg-transparent border-none focus:ring-0 text-on-surface placeholder:text-outline-variant w-full font-medium" 
                  placeholder={i === 0 ? '今天发生了什么好事？' : i === 1 ? '哪怕只是喝了一杯好咖啡' : '写下你的小确幸...'} 
                  type="text" 
                  value={text}
                  onChange={(e) => updateGratitude(i, e.target.value)}
                />
                {text && (
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      updateGratitude(i, '');
                    }}
                    className="p-1 text-outline hover:text-error transition-opacity"
                  >
                    <Icon name="close" className="text-sm" />
                  </button>
                )}
              </div>
            ))}
          </div>
          <button 
            onClick={() => fetchHistory('gratitude')}
            className="w-full text-center text-xs text-primary font-bold py-2 opacity-60 hover:opacity-100"
          >
            查看往日好事记录
          </button>
        </div>

        <div className="col-span-1 p-5 bg-tertiary-fixed rounded-lg cloud-shadow flex flex-col justify-between aspect-square relative overflow-hidden">
          <div className="relative z-10">
            <h3 className="font-bold text-on-tertiary-fixed">上传幸福时刻</h3>
            <p className="text-xs text-on-tertiary-fixed-variant mt-1">定格当下的喜悦</p>
          </div>
          <div className="relative z-10 self-center">
            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleUploadMoment} />
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="w-14 h-14 rounded-full soul-gradient text-on-primary shadow-lg flex items-center justify-center active:scale-90 transition-transform"
            >
              <Icon name="add_a_photo" />
            </button>
          </div>
          <div className="absolute -bottom-4 -right-4 opacity-10">
            <Icon name="image" className="text-9xl" />
          </div>
        </div>

        <div className="col-span-1 p-5 bg-secondary-container rounded-lg cloud-shadow flex flex-col justify-between aspect-square overflow-hidden relative cursor-pointer" onClick={() => fetchHistory('moment')}>
          <div className="relative z-10">
            <h3 className="font-bold text-on-secondary-fixed">往日的回响</h3>
            <p className="text-xs text-on-secondary-fixed-variant mt-1">回顾那些发光的日子</p>
          </div>
          <div className="relative z-10 mt-auto">
            <div className="flex -space-x-2">
              {moments.slice(0, 3).map((m, i) => (
                <div key={i} className="w-8 h-8 rounded-full border-2 border-secondary-container overflow-hidden bg-surface">
                  <img src={m.imageUrl} alt="memory" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </div>
              ))}
              {moments.length > 3 && (
                <div className="w-8 h-8 rounded-full bg-on-secondary-fixed/10 flex items-center justify-center text-[10px] font-bold text-on-secondary-fixed">
                  +{moments.length - 3}
                </div>
              )}
            </div>
          </div>
          <div className="absolute -top-6 -right-6 opacity-10">
            <Icon name="history" className="text-9xl rotate-12" />
          </div>
        </div>
      </div>

      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold tracking-tight">心迹流转</h3>
          <div className="flex gap-4">
            <button onClick={() => setShowMindFlowModal(true)} className="text-primary text-sm font-semibold flex items-center gap-1">
              <Icon name="add" className="text-sm" /> 记录
            </button>
            <button onClick={() => fetchHistory('mindFlow')} className="text-primary text-sm font-semibold flex items-center gap-1">
              全部记录 <Icon name="chevron_right" className="text-sm" />
            </button>
          </div>
        </div>
        <div className="space-y-4">
          {mindFlows.map((item, i) => (
            <div key={i} className="p-4 bg-surface-container-low rounded-lg flex gap-4 items-start">
              <div className={`w-10 h-10 rounded-full bg-white flex-shrink-0 flex items-center justify-center ${item.color} shadow-sm`}>
                <Icon name={item.icon} />
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-secondary font-bold uppercase tracking-widest">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </span>
                  <span className="text-[10px] text-outline">
                    {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="text-on-surface font-medium">{item.text}</p>
              </div>
              <button 
                onClick={() => handleDelete('mindFlow', item.id)}
                className="p-2 text-outline hover:text-error transition-colors"
              >
                <Icon name="delete" className="text-sm" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Mind Flow Modal */}
      <AnimatePresence>
        {showMindFlowModal && (
          <div className="fixed inset-0 z-[110] bg-black/40 backdrop-blur-sm flex items-center justify-center p-6">
            <motion.div 
              key="mind-flow-modal"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-surface w-full max-w-sm rounded-[2.5rem] p-8 space-y-6 shadow-2xl"
            >
              <h3 className="text-xl font-bold text-primary">记录此刻的心情</h3>
              <textarea 
                value={mindFlowText}
                onChange={(e) => setMindFlowText(e.target.value)}
                placeholder="此刻你在想什么..."
                className="w-full h-32 p-4 bg-surface-container-low rounded-2xl border-none focus:ring-2 focus:ring-primary/20 resize-none"
                autoFocus
              />
              <div className="flex gap-4">
                <button 
                  onClick={() => setShowMindFlowModal(false)}
                  className="flex-1 py-4 rounded-full bg-surface-container-lowest text-secondary font-bold"
                >
                  取消
                </button>
                <button 
                  onClick={handleAddMindFlow}
                  className="flex-1 py-4 rounded-full soul-gradient text-on-primary font-bold"
                >
                  记录
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* History Modal */}
      <AnimatePresence>
        {showHistory && (
          <div className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6">
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="bg-surface w-full max-w-2xl h-[80vh] rounded-t-[3rem] sm:rounded-[3rem] p-8 overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-2xl font-bold text-primary">
                  {historyType === 'gratitude' ? '往日好事' : historyType === 'moment' ? '幸福时刻' : '心迹记录'}
                </h3>
                <button onClick={() => setShowHistory(false)} className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center">
                  <Icon name="close" />
                </button>
              </div>
              <div className="space-y-6">
                {historyData.map((item, i) => (
                  <div key={i} className="p-6 bg-surface-container-low rounded-2xl space-y-3">
                    <p className="text-xs font-bold text-secondary uppercase tracking-widest">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </p>
                    {historyType === 'gratitude' ? (
                      <div className="flex justify-between items-start">
                        <ul className="space-y-2 flex-1">
                          {item.items.map((it: string, idx: number) => it && <li key={idx} className="flex gap-3 items-center"><span className="text-primary font-bold">0{idx+1}</span> {it}</li>)}
                        </ul>
                        <button 
                          onClick={() => handleDelete('gratitudes', item.id)}
                          className="p-2 text-outline hover:text-error transition-colors"
                        >
                          <Icon name="delete" className="text-sm" />
                        </button>
                      </div>
                    ) : historyType === 'moment' ? (
                      <div className="relative group">
                        <img src={item.imageUrl} className="w-full rounded-xl" referrerPolicy="no-referrer" />
                        <button 
                          onClick={() => handleDelete('moments', item.id)}
                          className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center transition-opacity"
                        >
                          <Icon name="delete" className="text-sm" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex justify-between items-start">
                        <p className="text-on-surface flex-1">{item.text}</p>
                        <button 
                          onClick={() => handleDelete('mindFlow', item.id)}
                          className="p-2 text-outline hover:text-error transition-colors"
                        >
                          <Icon name="delete" className="text-sm" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

const LifeAnchors = ({ user }: { user: User }) => {
  const [anchors, setAnchors] = useState<Record<string, boolean>>({});
  const [goals, setGoals] = useState<any[]>([]);
  const [vision, setVision] = useState<any>(null);
  const [scripts, setScripts] = useState<any[]>([]);
  const [exampleScripts, setExampleScripts] = useState<any[]>([]);
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState<any>(null);
  const [showVisionModal, setShowVisionModal] = useState(false);
  const [visionText, setVisionText] = useState('');
  const [showScriptModal, setShowScriptModal] = useState(false);
  const [editingScript, setEditingScript] = useState<any>(null);
  const [showScriptHistory, setShowScriptHistory] = useState(false);

  const fetchData = async () => {
    if (!user) return;
    const data = await api.getData(user.id);
    setAnchors(data.anchors || {});
    setGoals(data.goals || []);
    setVision(data.vision || { text: "", progress: 0 });
    setScripts(data.scripts || []);
    setExampleScripts(data.exampleScripts || []);
    if (data.vision) setVisionText(data.vision.text);
  };

  const handleDelete = async (collection: string, id: string) => {
    await api.deleteData(user.id, collection, id);
    fetchData();
    setShowGoalModal(false);
    setShowScriptModal(false);
    setShowScriptHistory(false);
  };

  const handleClearVision = async () => {
    setVisionText('');
    await api.postData(user.id, 'vision', { text: '', progress: 0 });
    fetchData();
    setShowVisionModal(false);
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const toggleAnchor = async (anchorId: string) => {
    const newAnchors = { ...anchors, [anchorId]: !anchors[anchorId] };
    setAnchors(newAnchors);
    await api.postData(user.id, 'anchors', newAnchors);
  };

  const handleAddGoal = async (title: string) => {
    await api.postData(user.id, 'goals', {
      title,
      progress: '进行中',
      completed: false
    });
    setShowGoalModal(false);
    setEditingGoal(null);
    fetchData();
  };

  const updateGoalTitle = async (id: string, title: string) => {
    await api.updateData(user.id, 'goals', id, { title });
    setShowGoalModal(false);
    setEditingGoal(null);
    fetchData();
  };

  const handleSaveVision = async () => {
    const newVision = { ...vision, text: visionText, progress: vision?.progress || 0 };
    setVision(newVision);
    await api.postData(user.id, 'vision', newVision);
    setShowVisionModal(false);
  };

  const handleAddScript = async (scene: string, text: string) => {
    await api.postData(user.id, 'scripts', {
      scene,
      text,
      color: 'border-primary',
      textColor: 'text-primary'
    });
    setShowScriptModal(false);
    setEditingScript(null);
    fetchData();
  };

  const updateScript = async (id: string, field: string, value: string) => {
    await api.updateData(user.id, 'scripts', id, { [field]: value });
    setShowScriptModal(false);
    setEditingScript(null);
    fetchData();
  };

  const toggleGoal = async (id: string, completed: boolean) => {
    await api.updateData(user.id, 'goals', id, { completed: !completed });
    fetchData();
  };

  const anchorItems = [
    { id: 'water', title: '清润补水', sub: '给细胞一个拥抱', icon: 'water_drop', color: 'text-blue-500', bgColor: 'bg-blue-50' },
    { id: 'meal', title: '温热进餐', sub: '能量缓慢回归', icon: 'restaurant', color: 'text-orange-500', bgColor: 'bg-orange-50' },
    { id: 'sleep', title: '充足睡眠', sub: '在梦中修复', icon: 'bedtime', color: 'text-indigo-500', bgColor: 'bg-indigo-50' },
    { id: 'sun', title: '接收阳光', sub: '自然的血清素', icon: 'light_mode', color: 'text-yellow-600', bgColor: 'bg-yellow-50' },
  ];

  const displayScripts = scripts.length >= 2 
    ? [...scripts].reverse().slice(0, 2) 
    : [...scripts].reverse().concat(exampleScripts).slice(0, 2);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-8"
    >
      <section>
        <h2 className="text-3xl font-bold font-headline leading-tight text-on-background">
          在这里，<br/>找回你的节奏。
        </h2>
        <p className="text-on-surface-variant text-lg">今天也是值得温柔对待自己的一天。</p>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <Icon name="anchor" className="text-secondary" />
            基础自愈锚点
          </h3>
          <span className="text-xs font-label uppercase tracking-widest text-outline">Pete Walker 修复指南</span>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {anchorItems.map((item) => (
            <div key={item.id} className="bg-surface-container-lowest p-6 rounded-lg cloud-shadow flex flex-col items-center text-center space-y-3 group transition-all hover:translate-y-[-4px]">
              <div className={`w-12 h-12 rounded-full ${item.bgColor} flex items-center justify-center ${item.color}`}>
                <Icon name={item.icon} className="text-3xl" />
              </div>
              <div>
                <p className="font-bold text-on-surface">{item.title}</p>
                <p className="text-xs text-on-surface-variant">{item.sub}</p>
              </div>
              <button 
                onClick={() => toggleAnchor(item.id)}
                className={`w-full py-2 rounded-full text-sm font-medium active:scale-95 transition-transform ${anchors[item.id] ? 'bg-primary-container text-on-primary-container' : 'bg-surface-container-low text-primary'}`}
              >
                {anchors[item.id] ? '已达成' : '打卡'}
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#e9e8e3]/40 p-6 rounded-lg space-y-4">
          <div className="flex items-center gap-2 text-primary">
            <Icon name="target" />
            <h3 className="font-bold">短期目标</h3>
          </div>
          <div className="space-y-3">
            {goals.map((goal) => (
              <div key={goal.id} className="bg-surface-container-lowest p-4 rounded-lg cloud-shadow flex items-start gap-3">
                <button 
                  onClick={() => toggleGoal(goal.id, goal.completed)}
                  className={`mt-1 w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${goal.completed ? 'bg-primary border-primary' : 'border-primary-container'}`}
                >
                  {goal.completed && <Icon name="check" className="text-[10px] text-white font-bold" />}
                </button>
                <div className="flex-1 flex justify-between items-start">
                  <div 
                    className="cursor-pointer"
                    onClick={() => {
                      setEditingGoal(goal);
                      setShowGoalModal(true);
                    }}
                  >
                    <p className={`font-medium ${goal.completed ? 'line-through opacity-50' : ''}`}>
                      {goal.title}
                    </p>
                    <p className="text-xs text-outline-variant">{goal.progress}</p>
                  </div>
                  <button 
                    onClick={() => handleDelete('goals', goal.id)}
                    className="p-2 text-outline hover:text-error transition-colors"
                  >
                    <Icon name="delete" className="text-sm" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <button 
            onClick={() => {
              setEditingGoal(null);
              setShowGoalModal(true);
            }}
            className="w-full flex items-center justify-center gap-2 py-3 border-2 border-dashed border-outline-variant rounded-lg text-outline text-sm hover:border-primary hover:text-primary transition-colors"
          >
            <Icon name="add" className="text-sm" />
            添加新的锚点
          </button>
        </div>

        <div className="soul-gradient p-6 rounded-lg text-on-primary space-y-4 shadow-xl cursor-pointer" onClick={() => setShowVisionModal(true)}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Icon name="auto_awesome" />
              <h3 className="font-bold">长期愿景</h3>
            </div>
            <Icon name="edit" className="text-sm opacity-60" />
          </div>
          <div className="min-h-[80px]">
            <p className="text-sm leading-relaxed opacity-90 italic">
              {vision?.text || '点击编辑你的长期愿景...'}
            </p>
          </div>
          <div className="flex items-center justify-between pt-4 border-t border-white/20">
            <span className="text-xs font-label">进度: {vision?.progress || 0}%</span>
            <div className="h-1 w-24 bg-white/20 rounded-full overflow-hidden">
              <div className="h-full bg-white" style={{ width: `${vision?.progress || 0}%` }}></div>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <Icon name="security" className="text-error" />
            设定边界：沟通剧本
          </h3>
          <div className="flex gap-4">
            <button onClick={() => {
              setEditingScript(null);
              setShowScriptModal(true);
            }} className="text-primary text-sm font-semibold flex items-center gap-1">
              <Icon name="add" className="text-sm" /> 新增
            </button>
            <button onClick={() => setShowScriptHistory(true)} className="text-primary text-sm font-semibold flex items-center gap-1">
              全部记录 <Icon name="chevron_right" className="text-sm" />
            </button>
          </div>
        </div>
        <div className="space-y-3">
          {displayScripts.map((script) => (
            <div key={script.id} className={`bg-surface-container-low p-5 rounded-lg border-l-4 ${script.color} group relative`}>
              <div className="flex justify-between items-start mb-2">
                <p className={`text-xs font-label ${script.textColor} uppercase tracking-tighter`}>
                  {script.scene}
                </p>
                {!script.isExample && (
                  <div className="flex gap-2">
                    <button 
                      onClick={() => {
                        setEditingScript(script);
                        setShowScriptModal(true);
                      }}
                      className={`text-xs ${script.textColor}/80 transition-opacity`}
                    >
                      <Icon name="edit" className="text-sm" />
                    </button>
                    <button 
                      onClick={() => handleDelete('scripts', script.id)}
                      className={`text-xs text-error/80 transition-opacity`}
                    >
                      <Icon name="delete" className="text-sm" />
                    </button>
                  </div>
                )}
              </div>
              <p className="text-on-surface leading-relaxed">
                {script.text}
              </p>
              <div className="mt-4 flex gap-2">
                <button 
                  onClick={() => navigator.clipboard.writeText(script.text)}
                  className={`${script.textColor}/10 ${script.textColor} px-4 py-1.5 bg-current text-xs rounded-full font-bold active:bg-opacity-20 transition-colors`}
                >
                  复制话术
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="py-6 flex justify-center">
        <div className="relative w-full aspect-[2/1] bg-surface-container rounded-xl overflow-hidden">
          <img 
            className="w-full h-full object-cover opacity-60 mix-blend-multiply" 
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuBkSOYjBevWoSUaZg5Y9IYsvV8r44ygDbMj3D12ValB9wJrcnfEQsSpQ6n9ZzUTC5KCavOTvaI3om3YRZNbrO17aNylpiiapaTYVcQcZCGhA4gGLJMXmOlPrjuq8b89C0vRiIITM9WhMAiT0DUwysoov9kM__qdsEhcSHhxbl-I3F4HFrcUPmkFN-1V5kYB2i0Um15kSBeCIsrczzy2t7lkRmRWr7HftYuOzhHf19HM2o5KiDyDrE_HPGXXXM2uu0YGNL2MAlltP1VI" 
            alt="Nature landscape"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6">
            <Icon name="nature_people" className="text-4xl text-primary/40 mb-2" />
            <p className="text-on-surface-variant font-medium">慢慢来，你正在找回自己。</p>
          </div>
        </div>
      </section>

      {/* Goal Modal */}
      <AnimatePresence>
        {showGoalModal && (
          <div className="fixed inset-0 z-[110] bg-black/40 backdrop-blur-sm flex items-center justify-center p-6">
            <motion.div 
              key={editingGoal?.id || 'new-goal'}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-surface w-full max-w-sm rounded-[2.5rem] p-8 space-y-6 shadow-2xl"
            >
              <h3 className="text-xl font-bold text-primary">{editingGoal ? '编辑目标' : '新增目标'}</h3>
              <input 
                type="text"
                defaultValue={editingGoal?.title || ''}
                placeholder="输入目标内容..."
                className="w-full p-4 bg-surface-container-low rounded-2xl border-none focus:ring-2 focus:ring-primary/20"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const val = e.currentTarget.value;
                    if (editingGoal) updateGoalTitle(editingGoal.id, val);
                    else handleAddGoal(val);
                  }
                }}
                id="goal-input"
                autoFocus
              />
              <div className="flex gap-4">
                <button 
                  onClick={() => setShowGoalModal(false)}
                  className="flex-1 py-4 rounded-full bg-surface-container-lowest text-secondary font-bold"
                >
                  取消
                </button>
                {editingGoal && (
                  <button 
                    onClick={() => handleDelete('goals', editingGoal.id)}
                    className="w-14 h-14 rounded-full bg-error/10 text-error flex items-center justify-center"
                  >
                    <Icon name="delete" />
                  </button>
                )}
                <button 
                  onClick={() => {
                    const val = (document.getElementById('goal-input') as HTMLInputElement).value;
                    if (editingGoal) updateGoalTitle(editingGoal.id, val);
                    else handleAddGoal(val);
                  }}
                  className="flex-1 py-4 rounded-full soul-gradient text-on-primary font-bold"
                >
                  保存
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Vision Modal */}
      <AnimatePresence>
        {showVisionModal && (
          <div className="fixed inset-0 z-[110] bg-black/40 backdrop-blur-sm flex items-center justify-center p-6">
            <motion.div 
              key="vision-modal"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-surface w-full max-w-sm rounded-[2.5rem] p-8 space-y-6 shadow-2xl"
            >
              <h3 className="text-xl font-bold text-primary">长期愿景</h3>
              <textarea 
                value={visionText}
                onChange={(e) => setVisionText(e.target.value)}
                placeholder="你的长期愿景是..."
                className="w-full h-48 p-4 bg-surface-container-low rounded-2xl border-none focus:ring-2 focus:ring-primary/20 resize-none"
                autoFocus
              />
              <div className="flex gap-4">
                <button 
                  onClick={() => setShowVisionModal(false)}
                  className="flex-1 py-4 rounded-full bg-surface-container-lowest text-secondary font-bold"
                >
                  取消
                </button>
                <button 
                  onClick={handleClearVision}
                  className="w-14 h-14 rounded-full bg-error/10 text-error flex items-center justify-center"
                >
                  <Icon name="delete_sweep" />
                </button>
                <button 
                  onClick={handleSaveVision}
                  className="flex-1 py-4 rounded-full soul-gradient text-on-primary font-bold"
                >
                  保存
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Script Modal */}
      <AnimatePresence>
        {showScriptModal && (
          <div className="fixed inset-0 z-[110] bg-black/40 backdrop-blur-sm flex items-center justify-center p-6">
            <motion.div 
              key={editingScript?.id || 'new-script'}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-surface w-full max-w-sm rounded-[2.5rem] p-8 space-y-6 shadow-2xl"
            >
              <h3 className="text-xl font-bold text-primary">{editingScript ? '编辑剧本' : '新增剧本'}</h3>
              <div className="space-y-4">
                <input 
                  type="text"
                  defaultValue={editingScript?.scene || ''}
                  placeholder="场景 (如：拒绝加班)"
                  className="w-full p-4 bg-surface-container-low rounded-2xl border-none focus:ring-2 focus:ring-primary/20"
                  id="script-scene"
                  autoFocus
                />
                <textarea 
                  defaultValue={editingScript?.text || ''}
                  placeholder="话术内容..."
                  className="w-full h-32 p-4 bg-surface-container-low rounded-2xl border-none focus:ring-2 focus:ring-primary/20 resize-none"
                  id="script-text"
                />
              </div>
              <div className="flex gap-4">
                <button 
                  onClick={() => setShowScriptModal(false)}
                  className="flex-1 py-4 rounded-full bg-surface-container-lowest text-secondary font-bold"
                >
                  取消
                </button>
                {editingScript && (
                  <button 
                    onClick={() => handleDelete('scripts', editingScript.id)}
                    className="w-14 h-14 rounded-full bg-error/10 text-error flex items-center justify-center"
                  >
                    <Icon name="delete" />
                  </button>
                )}
                <button 
                  onClick={() => {
                    const scene = (document.getElementById('script-scene') as HTMLInputElement).value;
                    const text = (document.getElementById('script-text') as HTMLTextAreaElement).value;
                    if (editingScript) {
                      updateScript(editingScript.id, 'scene', scene);
                      updateScript(editingScript.id, 'text', text);
                    } else {
                      handleAddScript(scene, text);
                    }
                  }}
                  className="flex-1 py-4 rounded-full soul-gradient text-on-primary font-bold"
                >
                  保存
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Script History Modal */}
      <AnimatePresence>
        {showScriptHistory && (
          <div className="fixed inset-0 z-[110] bg-black/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6">
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="bg-surface w-full max-w-2xl h-[80vh] rounded-t-[3rem] sm:rounded-[3rem] p-8 overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-2xl font-bold text-primary">全部沟通剧本</h3>
                <button onClick={() => setShowScriptHistory(false)} className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center">
                  <Icon name="close" />
                </button>
              </div>
              <div className="space-y-4">
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-outline uppercase tracking-widest">示例剧本</h4>
                  {exampleScripts.map((script) => (
                    <div key={script.id} className={`bg-surface-container-low p-5 rounded-lg border-l-4 ${script.color}`}>
                      <div className="flex justify-between items-start mb-2">
                        <p className={`text-xs font-label ${script.textColor} uppercase tracking-tighter`}>
                          {script.scene}
                        </p>
                      </div>
                      <p className="text-on-surface leading-relaxed">{script.text}</p>
                    </div>
                  ))}
                </div>
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-outline uppercase tracking-widest">我的剧本</h4>
                  {scripts.map((script) => (
                    <div key={script.id} className={`bg-surface-container-low p-5 rounded-lg border-l-4 ${script.color}`}>
                      <div className="flex justify-between items-start mb-2">
                        <p className={`text-xs font-label ${script.textColor} uppercase tracking-tighter`}>
                          {script.scene}
                        </p>
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => {
                              setEditingScript(script);
                              setShowScriptModal(true);
                            }}
                            className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-secondary"
                          >
                            <Icon name="edit" className="text-sm" />
                          </button>
                          <button 
                            onClick={() => handleDelete('scripts', script.id)}
                            className="w-8 h-8 rounded-full bg-error/10 flex items-center justify-center text-error"
                          >
                            <Icon name="delete" className="text-sm" />
                          </button>
                          <span className="text-[10px] text-outline ml-2">
                            {new Date(script.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <p className="text-on-surface leading-relaxed">{script.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// --- Main App ---

export default function App() {
  const [activeTab, setActiveTab] = useState('safe');
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [usernameInput, setUsernameInput] = useState('');

  useEffect(() => {
    const savedUser = localStorage.getItem('mindful_user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const [loginError, setLoginError] = useState<string | null>(null);

  const handleLogin = async () => {
    if (!usernameInput.trim()) {
      setLoginError("请输入用户名");
      return;
    }
    setLoginError(null);
    try {
      const u = await api.login(usernameInput);
      setUser(u);
      localStorage.setItem('mindful_user', JSON.stringify(u));
    } catch (error: any) {
      console.error("Login failed:", error);
      // 如果后端返回了错误 JSON，尝试打印它
      if (error instanceof Response) {
        try {
          const errData = await error.json();
          console.error("Server error data:", errData);
        } catch (e) {}
      }
      setLoginError("登录失败，请检查网络或联系管理员。");
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('mindful_user');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="animate-breath soul-gradient w-16 h-16 rounded-full blur-xl"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-surface flex flex-col items-center justify-center p-6 text-center space-y-8">
        <div className="w-24 h-24 rounded-full soul-gradient flex items-center justify-center text-white shadow-2xl">
          <Icon name="spa" className="text-5xl" />
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl font-headline font-bold text-primary">心漫流 iStream</h1>
          <p className="text-on-surface-variant">开启你的正念之旅</p>
        </div>
        
        <div className="w-full max-w-xs space-y-4">
          <input 
            type="text" 
            placeholder="输入你的昵称"
            value={usernameInput}
            onChange={(e) => setUsernameInput(e.target.value)}
            className="w-full px-6 py-4 rounded-2xl bg-surface-container-low border-none focus:ring-2 focus:ring-primary/20 text-center font-bold"
          />
          
          {loginError && (
            <div className="bg-error/10 text-error px-4 py-2 rounded-xl text-sm flex items-center justify-center gap-2 animate-shake">
              <Icon name="error" className="text-lg" />
              {loginError}
            </div>
          )}

          <button 
            onClick={handleLogin}
            className="w-full soul-gradient text-on-primary px-8 py-4 rounded-full font-bold shadow-lg flex items-center justify-center gap-3 active:scale-95 transition-all"
          >
            <Icon name="login" /> 开始正念之旅
          </button>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-surface">
        <Header onLogout={handleLogout} />
        
        <main className="pt-24 pb-32 px-6 max-w-2xl mx-auto">
          <AnimatePresence mode="wait">
            {activeTab === 'safe' && <motion.div key="safe" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><SafeSpace /></motion.div>}
            {activeTab === 'mindful' && <motion.div key="mindful" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><MindfulAwareness user={user} /></motion.div>}
            {activeTab === 'joy' && <motion.div key="joy" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><SmallJoys user={user} /></motion.div>}
            {activeTab === 'anchor' && <motion.div key="anchor" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><LifeAnchors user={user} /></motion.div>}
          </AnimatePresence>
        </main>

        <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />

        {/* Floating Action Button */}
        <button className="fixed right-6 bottom-28 w-14 h-14 soul-gradient rounded-full shadow-lg flex items-center justify-center text-on-primary animate-bounce-slow z-40 active:scale-95 transition-transform">
          <Icon name="auto_awesome" />
        </button>

        {/* Decorative Background Elements */}
        <div className="fixed top-0 left-0 w-full h-full pointer-events-none -z-10 overflow-hidden">
          <div className="absolute top-[10%] left-[5%] w-32 h-32 bg-secondary-container/20 rounded-full blur-2xl"></div>
          <div className="absolute bottom-[10%] right-[10%] w-48 h-48 bg-primary-container/20 rounded-full blur-2xl"></div>
        </div>
      </div>
    </ErrorBoundary>
  );
}
