import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Timer, RefreshCw, CheckCircle2, Info, Play } from 'lucide-react';

// --- Types ---
interface Difference {
  id: number;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  width: number; // percentage
  height: number; // percentage
  description: string;
  knowledge: string;
}

const GAME_DURATION = 180; // 3 minutes in seconds

const DIFFERENCES_DATA: Difference[] = [
  {
    id: 1,
    x: 45,
    y: 22,
    width: 10,
    height: 10,
    description: "领口花纹",
    knowledge: "唐代服饰领口设计精巧，不同身份的人群在花纹选择上有严格区分，贵族多用复杂花卉，平民则简朴。"
  },
  {
    id: 2,
    x: 55,
    y: 20,
    width: 15,
    height: 60,
    description: "披帛颜色",
    knowledge: "披帛的色彩搭配体现了唐人的审美情趣。不同场合下披帛的颜色选择各异，反映了当时丰富的染色技术。"
  },
  {
    id: 3,
    x: 40,
    y: 88,
    width: 20,
    height: 8,
    description: "襦裙长度",
    knowledge: "襦裙的长度在唐代不同时期有所变化。盛唐时期流行长裙曳地，展现出雍容华贵的仪态。"
  },
  {
    id: 4,
    x: 35,
    y: 93,
    width: 30,
    height: 6,
    description: "鞋子款式",
    knowledge: "唐代女性鞋履款式多样，如云头履、翘头履等。鞋尖的装饰和材质往往能体现主人的社会地位。"
  }
];

// --- Audio Helper ---
const playSound = (type: 'correct' | 'wrong') => {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    if (type === 'correct') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, ctx.currentTime);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.1);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    }
  } catch (e) {
    console.error('Audio error', e);
  }
};

export default function App() {
  const [gameState, setGameState] = useState<'start' | 'loading' | 'playing' | 'won' | 'lost'>('start');
  const [foundIds, setFoundIds] = useState<number[]>([]);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [feedback, setFeedback] = useState<{ x: number; y: number; type: 'correct' | 'wrong' } | null>(null);
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const initGame = () => {
    setGameState('loading');
    setFoundIds([]);
    setTimeLeft(GAME_DURATION);
    setTimeout(() => {
      setGameState('playing');
    }, 800);
  };

  useEffect(() => {
    if (gameState === 'playing' && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            setGameState('lost');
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
  }, [gameState, timeLeft]);

  const handleImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (gameState !== 'playing') return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    const hit = DIFFERENCES_DATA.find(diff => {
      return (
        x >= diff.x &&
        x <= diff.x + diff.width &&
        y >= diff.y &&
        y <= diff.y + diff.height &&
        !foundIds.includes(diff.id)
      );
    });

    if (hit) {
      const newFoundIds = [...foundIds, hit.id];
      setFoundIds(newFoundIds);
      setFeedback({ x, y, type: 'correct' });
      playSound('correct');
      if (newFoundIds.length === DIFFERENCES_DATA.length) {
        setGameState('won');
      }
    } else {
      setFeedback({ x, y, type: 'wrong' });
      playSound('wrong');
      if ('vibrate' in navigator) {
        navigator.vibrate(50);
      }
    }
    setTimeout(() => setFeedback(null), 600);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-[#F5F5DC] text-[#5A3E2B] font-serif-sc selection:bg-[#D2B48C]/30">
      <header className="p-6 flex justify-between items-center border-b border-[#D2B48C]/30 bg-white/50 backdrop-blur-sm sticky top-0 z-10">
        <h1 className="text-4xl font-calligraphy tracking-widest text-[#A0522D]">
          唐风霓裳 · 找不同
        </h1>
        
        {gameState === 'playing' && (
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full shadow-sm border border-[#D2B48C]/20">
              <Timer className="w-5 h-5 text-[#A0522D]" />
              <span className={`font-mono font-bold text-xl ${timeLeft < 30 ? "text-red-500 animate-pulse" : ""}`}>
                {formatTime(timeLeft)}
              </span>
            </div>
            <div className="flex items-center gap-2 bg-[#A0522D] text-white px-4 py-2 rounded-full shadow-md">
              <CheckCircle2 className="w-5 h-5" />
              <span className="font-bold">{foundIds.length} / {DIFFERENCES_DATA.length}</span>
            </div>
          </div>
        )}
      </header>

      <main className="max-w-6xl mx-auto p-4 md:p-8">
        <AnimatePresence mode="wait">
          {gameState === 'start' && (
            <motion.div 
              key="start"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex flex-col items-center justify-center py-20 text-center"
            >
              <div className="mb-8 relative">
                <div className="absolute -inset-4 border-2 border-[#A0522D] rounded-lg rotate-3 opacity-20"></div>
                <div className="absolute -inset-4 border-2 border-[#A0522D] rounded-lg -rotate-3 opacity-20"></div>
                <h2 className="text-7xl font-calligraphy text-[#A0522D] mb-4 relative z-10">大唐风华</h2>
                <p className="text-xl text-[#8B4513] italic">领略襦裙之美，探寻盛世细节</p>
              </div>
              
              <div className="max-w-md bg-white/60 p-8 rounded-2xl border border-[#D2B48C]/40 shadow-xl backdrop-blur-md mb-12">
                <h3 className="font-bold mb-4 text-lg border-b border-[#D2B48C]/30 pb-2">游戏规则</h3>
                <ul className="text-left space-y-3 text-[#5A3E2B]">
                  <li className="flex gap-2 items-start">
                    <span className="w-5 h-5 rounded-full bg-[#A0522D] text-white flex items-center justify-center text-xs mt-1 flex-shrink-0">1</span>
                    <span>观察左右两幅唐代仕女图，找出 4 处细微差异。</span>
                  </li>
                  <li className="flex gap-2 items-start">
                    <span className="w-5 h-5 rounded-full bg-[#A0522D] text-white flex items-center justify-center text-xs mt-1 flex-shrink-0">2</span>
                    <span>点击差异位置进行标记，正确会有金色光圈提示。</span>
                  </li>
                  <li className="flex gap-2 items-start">
                    <span className="w-5 h-5 rounded-full bg-[#A0522D] text-white flex items-center justify-center text-xs mt-1 flex-shrink-0">3</span>
                    <span>限时 3 分钟，全部找齐后可解锁服饰科普知识。</span>
                  </li>
                </ul>
              </div>

              <button 
                onClick={initGame}
                className="group relative px-12 py-4 bg-[#A0522D] text-white rounded-full font-bold text-2xl shadow-2xl hover:bg-[#8B4513] transition-all active:scale-95 overflow-hidden"
              >
                <span className="relative z-10 flex items-center gap-3">
                  <Play className="fill-current" /> 开始游戏
                </span>
                <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
              </button>
            </motion.div>
          )}

          {gameState === 'loading' && (
            <motion.div 
              key="loading"
              className="flex flex-col items-center justify-center py-40"
            >
              <div className="relative w-24 h-24">
                <motion.div 
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  className="absolute inset-0 border-4 border-[#D2B48C]/20 border-t-[#A0522D] rounded-full"
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <RefreshCw className="w-8 h-8 text-[#A0522D] animate-pulse" />
                </div>
              </div>
              <p className="mt-8 text-xl font-medium text-[#A0522D] animate-pulse">正在绘制大唐画卷...</p>
            </motion.div>
          )}

          {gameState === 'playing' && (
            <motion.div 
              key="playing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start"
            >
              <div className="relative group">
                <div className="absolute -top-4 -left-4 bg-[#A0522D] text-white px-4 py-1 rounded-br-xl font-bold shadow-lg z-10">原图</div>
                <div 
                  className="relative overflow-hidden rounded-2xl border-4 border-white shadow-2xl cursor-crosshair aspect-[3/4] bg-white"
                  onClick={handleImageClick}
                >
                  <img 
                    src="/image/original.jpg" 
                    alt="Tang Illustration Original" 
                    className="w-full h-full object-cover select-none"
                    referrerPolicy="no-referrer"
                  />
                  {foundIds.map(id => {
                    const diff = DIFFERENCES_DATA.find(d => d.id === id)!;
                    return (
                      <motion.div
                        key={`left-${id}`}
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="absolute border-2 border-yellow-400 rounded-full shadow-[0_0_15px_rgba(250,204,21,0.6)]"
                        style={{
                          left: `${diff.x}%`,
                          top: `${diff.y}%`,
                          width: `${diff.width}%`,
                          height: `${diff.height}%`,
                        }}
                      >
                        <div className="absolute inset-0 animate-ping border border-yellow-400 rounded-full opacity-50"></div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              <div className="relative">
                <div className="absolute -top-4 -left-4 bg-[#D2B48C] text-white px-4 py-1 rounded-br-xl font-bold shadow-lg z-10">找茬</div>
                <div 
                  className="relative overflow-hidden rounded-2xl border-4 border-white shadow-2xl cursor-crosshair aspect-[3/4] bg-white"
                  onClick={handleImageClick}
                >
                  <img 
                    src="/image/different.jpg" 
                    alt="Tang Illustration Modified" 
                    className="w-full h-full object-cover select-none"
                    referrerPolicy="no-referrer"
                  />
                  {foundIds.map(id => {
                    const diff = DIFFERENCES_DATA.find(d => d.id === id)!;
                    return (
                      <motion.div
                        key={`right-${id}`}
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="absolute border-2 border-yellow-400 rounded-full shadow-[0_0_15px_rgba(250,204,21,0.6)]"
                        style={{
                          left: `${diff.x}%`,
                          top: `${diff.y}%`,
                          width: `${diff.width}%`,
                          height: `${diff.height}%`,
                        }}
                      >
                        <div className="absolute inset-0 animate-ping border border-yellow-400 rounded-full opacity-50"></div>
                      </motion.div>
                    );
                  })}
                  {feedback && (
                    <motion.div
                      initial={{ scale: 0.5, opacity: 1 }}
                      animate={{ scale: 2, opacity: 0 }}
                      className={`absolute w-10 h-10 rounded-full border-4 pointer-events-none z-20 ${
                        feedback.type === 'correct' ? "border-yellow-400" : "border-red-500"
                      }`}
                      style={{ left: `${feedback.x}%`, top: `${feedback.y}%`, marginLeft: '-20px', marginTop: '-20px' }}
                    />
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {(gameState === 'won' || gameState === 'lost') && (
            <motion.div 
              key="end"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-w-2xl mx-auto bg-white rounded-3xl shadow-2xl overflow-hidden border border-[#D2B48C]/30"
            >
              <div className={`p-8 text-center text-white ${
                gameState === 'won' ? "bg-[#A0522D]" : "bg-[#5A3E2B]"
              }`}>
                <h2 className="text-4xl font-bold mb-2">
                  {gameState === 'won' ? "大获全胜！" : "再接再厉"}
                </h2>
                <p className="text-white/80">
                  {gameState === 'won' ? "你成功找出了所有服饰差异，真是不放过任何细节！" : "时间到了，大唐的秘密还在等待你去发现。"}
                </p>
              </div>

              <div className="p-8">
                {gameState === 'won' && (
                  <div className="mb-8">
                    <h3 className="text-xl font-bold text-[#A0522D] mb-4 flex items-center gap-2">
                      <Info className="w-5 h-5" /> 服饰科普
                    </h3>
                    <div className="space-y-4">
                      {DIFFERENCES_DATA.map(diff => (
                        <div key={`info-${diff.id}`} className="bg-[#F5F5DC] p-4 rounded-xl border-l-4 border-[#A0522D]">
                          <h4 className="font-bold text-[#A0522D] mb-1">{diff.description}</h4>
                          <p className="text-sm leading-relaxed">{diff.knowledge}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-4">
                  <button 
                    onClick={initGame}
                    className="flex-1 py-4 bg-[#A0522D] text-white rounded-xl font-bold shadow-lg hover:bg-[#8B4513] transition-colors flex items-center justify-center gap-2"
                  >
                    <RefreshCw className="w-5 h-5" /> {gameState === 'won' ? "再玩一次" : "重新开始"}
                  </button>
                  <button 
                    onClick={() => setGameState('start')}
                    className="flex-1 py-4 bg-[#D2B48C]/20 text-[#A0522D] rounded-xl font-bold border border-[#D2B48C]/40 hover:bg-[#D2B48C]/30 transition-colors"
                  >
                    返回主页
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="mt-auto p-8 text-center opacity-40 pointer-events-none">
        <div className="flex justify-center gap-8 mb-4">
          <div className="w-12 h-px bg-[#A0522D]"></div>
          <div className="text-xs tracking-[0.5em] uppercase">Tang Dynasty Aesthetic</div>
          <div className="w-12 h-px bg-[#A0522D]"></div>
        </div>
      </footer>
    </div>
  );
}
