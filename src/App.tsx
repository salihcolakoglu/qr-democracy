/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import jsQR from 'jsqr';

// --- TYPES ---
export interface PollOption {
  link: string;
  votes: number;
}
const MOCK_WINNER = {
  link: 'vitalik.eth',
  votes: 1247,
  percentage: 78.2,
};

const MOCK_RUNNERS = [
  { link: 'bridge.aave.com', votes: 203, pct: 12.7 },
  { link: 'warpcast.com/qr', votes: 89, pct: 5.6 },
  { link: 'manifold.xyz/qr', votes: 56, pct: 3.5 },
];

const MOCK_NFT = {
  id: '#4291',
  owner: '0xa3f1...c8d2',
  privateLink: 'fatih.io/links',
  publicLink: 'vitalik.eth',
  demandPool: '2.4',
  contributors: 47,
  topSuggestion: { link: 'bridge.aave.com', votes: 89 },
};

const MOCK_BLOCK = 18492011;
const MOCK_TX = '0xa3f...8c2';

// --- TIME LOGIC ---
const TRT_OFFSET_MINUTES = 3 * 60; // UTC+3, fixed
const RITUAL_HOUR_TRT = 3;
const RITUAL_MINUTE_TRT = 33;

function getNextRitualTime(now = new Date()) {
  const trtNow = new Date(now.getTime() + TRT_OFFSET_MINUTES * 60_000);
  const trtRitual = new Date(Date.UTC(
    trtNow.getUTCFullYear(),
    trtNow.getUTCMonth(),
    trtNow.getUTCDate(),
    RITUAL_HOUR_TRT,
    RITUAL_MINUTE_TRT,
    0, 0
  ));
  if (trtRitual.getTime() <= trtNow.getTime()) {
    trtRitual.setUTCDate(trtRitual.getUTCDate() + 1);
  }
  return new Date(trtRitual.getTime() - TRT_OFFSET_MINUTES * 60_000);
}

function getCountdown(now = new Date()) {
  const target = getNextRitualTime(now);
  const diffMs = Math.max(0, target.getTime() - now.getTime());
  const totalSeconds = Math.floor(diffMs / 1000);
  return {
    hours: Math.floor(totalSeconds / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

const pad = (n: number) => n.toString().padStart(2, '0');

// --- SHARED UI COMPONENTS ---
const Header = ({ children, statusDot, statusText, statusColor = 'ember-200' }: any) => (
  <header className="flex justify-between items-center px-12 py-8 border-b border-ink-200 relative z-10 font-mono text-[11px] tracking-brutal lowercase text-ink-700">
    <div className="flex items-center gap-2">
      {children || 'qr · democracy'}
    </div>
    {statusText && (
      <div className="flex items-center gap-3 font-mono text-[11px] tracking-brutal lowercase text-ink-700">
        <span className="hidden sm:inline">block {MOCK_BLOCK.toLocaleString()}</span>
        <span className={`text-${statusColor} flex items-center`}>
          ● <span className="ml-2">{statusText}</span>
        </span>
      </div>
    )}
  </header>
);

const Footer = ({ left, right }: any) => (
  <footer className="flex justify-between items-center px-12 py-8 border-t border-ink-200 relative z-10 font-mono text-[11px] tracking-brutal lowercase text-ink-600">
    <span>{left || 'think clearer · decide faster · ship anyway'}</span>
    <span>{right || 'v0.1 · open source · base l2'}</span>
  </footer>
);

// --- HOOKS ---
const useQRScanner = (onScan: (text: string) => void) => {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const src = e.target?.result as string;
      setImageSrc(src);

      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height);
          if (code) {
            onScan(code.data);
          } else {
            alert("No QR code found in the image. Please try another.");
            setImageSrc(null);
          }
        }
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      processFile(file);
    }
  };

  return { imageSrc, fileInputRef, handleFileChange, handleDrop };
};

// --- VIEWS ---

const HomeView = ({ setView }: { setView: (v: string) => void }) => {
  return (
    <div className="min-h-screen flex flex-col bg-grid animate-in fade-in duration-300">
      <Header statusText="base mainnet" />
      
      <main className="flex-1 flex flex-col items-center justify-center -mt-16 px-4">
        <h3 className="font-mono text-[11px] tracking-brutal lowercase text-ember-200 mb-8">
          — civilized rebellion —
        </h3>
        
        <h1 className="text-5xl md:text-6xl font-medium leading-tight text-center whitespace-pre-wrap max-w-3xl mb-8">
          {"Every QR code is\na small democracy."}
        </h1>
        
        <p className="text-lg text-ink-700 max-w-md text-center mb-12">
          Scan a physical QR. Suggest a link. Vote daily.<br/>
          At 03:33 TRT, the people decide where it points.
        </p>

        <div className="flex flex-wrap justify-center gap-3 mb-20">
          <button 
            onClick={() => setView('upload')}
            className="bg-ember-200 text-ember-900 font-mono text-[12px] tracking-brutal lowercase px-5 py-3 hover:bg-ember-100 active:scale-[0.98] transition-all"
          >
            upload a qr →
          </button>
          <button 
            onClick={() => setView('scan')}
            className="border border-civic-400 text-civic-200 font-mono text-[12px] tracking-brutal lowercase px-5 py-3 hover:bg-civic-400/10 active:scale-[0.98] transition-all"
          >
            scan & visit ↗
          </button>
          <button 
            onClick={() => setView('reveal')}
            className="border border-ink-300 text-ink-800 font-mono text-[12px] tracking-brutal lowercase px-5 py-3 hover:border-ink-600 transition-all"
          >
            see the 03:33 ritual ↗
          </button>
          <button 
            onClick={() => setView('ritual')}
            className="text-ink-700 hover:text-ink-900 font-mono text-[12px] tracking-brutal lowercase px-5 py-3 transition-colors"
          >
            live countdown →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-4xl w-full px-4">
          <div className="flex flex-col gap-2">
            <span className="font-mono text-[11px] tracking-brutal lowercase text-ember-200">— owner</span>
            <p className="text-ink-800 text-sm">wants broadcast power, ROI on their NFT, optionality between modes.</p>
          </div>
          <div className="flex flex-col gap-2">
            <span className="font-mono text-[11px] tracking-brutal lowercase text-ember-200">— voter</span>
            <p className="text-ink-800 text-sm">wants their voice heard, ritual belonging, reputation accumulation.</p>
          </div>
          <div className="flex flex-col gap-2">
            <span className="font-mono text-[11px] tracking-brutal lowercase text-ember-200">— scanner</span>
            <p className="text-ink-800 text-sm">wants discovery, surprise, the feeling of arriving somewhere alive.</p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

const UploadView = ({ setView, onUpload }: { setView: (v: string) => void, onUpload: (link: string) => void }) => {
  const [scanned, setScanned] = useState(false);
  const [decodedLink, setDecodedLink] = useState<string>('');

  const { imageSrc, fileInputRef, handleFileChange, handleDrop } = useQRScanner((text) => {
    setDecodedLink(text);
    setTimeout(() => setScanned(true), 1000);
  });

  return (
    <div className="min-h-screen flex flex-col animate-in fade-in duration-300">
      <Header statusText="uploading" statusColor="ember-200">
        <span className="cursor-pointer hover:text-ink-900" onClick={() => setView('home')}>← qr · democracy</span>
      </Header>
      
      <main className="flex-1 flex flex-col items-center justify-center -mt-10 px-4">
        <div className="text-center mb-8">
          <div className="font-mono text-[11px] tracking-brutal lowercase text-ember-200 mb-4">— upload image —</div>
          <h2 className="text-3xl font-medium">upload a qr code</h2>
        </div>

        <div 
          className="relative w-full max-w-sm aspect-square rounded-xl border border-ink-300 bg-ink-100 overflow-hidden shadow-2xl flex flex-col items-center justify-center cursor-pointer hover:border-ink-600 transition-colors"
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
        >
          <input 
            type="file" 
            accept="image/*" 
            className="hidden" 
            ref={fileInputRef}
            onChange={handleFileChange}
          />
          
          {imageSrc ? (
            <img src={imageSrc} className="absolute inset-0 w-full h-full object-cover" alt="Uploaded QR" />
          ) : (
            <div className="p-6 text-center flex flex-col items-center gap-4">
               <div className="w-12 h-12 rounded-full bg-ink-200 flex items-center justify-center border border-ink-300">
                 <svg className="w-5 h-5 text-ink-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                 </svg>
               </div>
               <div>
                 <p className="text-ink-700 font-mono text-sm leading-relaxed mb-1">click to upload</p>
                 <p className="text-ink-600 font-mono text-[10px]">or drag & drop an image</p>
               </div>
            </div>
          )}

          {scanned && (
            <div className="absolute inset-0 bg-ink-50/90 backdrop-blur flex flex-col items-center justify-center p-6 animate-in fade-in duration-500">
              <span className="font-mono text-[11px] tracking-brutal lowercase text-civic-200 mb-4">qr detected →</span>
              <p className="text-lg font-mono text-ink-900 mb-8 break-all text-center">{decodedLink}</p>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  onUpload(decodedLink);
                  setView('arena');
                }}
                className="bg-ember-200 text-ember-900 font-mono text-[12px] tracking-brutal lowercase px-5 py-3 hover:bg-ember-100 transition-colors"
              >
                continue to arena →
              </button>
            </div>
          )}
        </div>
      </main>

      <Footer left="the official Flutter app does this natively. this web companion allows image upload." right={null} />
    </div>
  );
};

const ScanView = ({ setView, getTargetLink }: { setView: (v: string) => void, getTargetLink: (id: string) => string }) => {
  const [scanned, setScanned] = useState(false);
  const [decodedLink, setDecodedLink] = useState<string>('');

  const { imageSrc, fileInputRef, handleFileChange, handleDrop } = useQRScanner((text) => {
    setDecodedLink(text);
    setTimeout(() => setScanned(true), 1000);
  });

  return (
    <div className="min-h-screen flex flex-col animate-in fade-in duration-300">
      <Header statusText="scanning" statusColor="civic-400">
        <span className="cursor-pointer hover:text-ink-900" onClick={() => setView('home')}>← qr · democracy</span>
      </Header>
      
      <main className="flex-1 flex flex-col items-center justify-center -mt-10 px-4">
        <div className="text-center mb-8">
          <div className="font-mono text-[11px] tracking-brutal lowercase text-civic-400 mb-4">— scan image —</div>
          <h2 className="text-3xl font-medium">scan to visit</h2>
        </div>

        <div 
          className="relative w-full max-w-sm aspect-square rounded-xl border border-ink-300 bg-ink-100 overflow-hidden shadow-2xl flex flex-col items-center justify-center cursor-pointer hover:border-ink-600 transition-colors"
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
        >
          <input 
            type="file" 
            accept="image/*" 
            className="hidden" 
            ref={fileInputRef}
            onChange={handleFileChange}
          />
          
          {imageSrc ? (
            <img src={imageSrc} className="absolute inset-0 w-full h-full object-cover" alt="Uploaded QR" />
          ) : (
            <div className="p-6 text-center flex flex-col items-center gap-4">
               <div className="w-12 h-12 rounded-full bg-ink-200 flex items-center justify-center border border-ink-300">
                 <svg className="w-5 h-5 text-ink-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                 </svg>
               </div>
               <div>
                 <p className="text-ink-700 font-mono text-sm leading-relaxed mb-1">click to select image</p>
                 <p className="text-ink-600 font-mono text-[10px]">simulating camera scan via upload</p>
               </div>
            </div>
          )}

          {scanned && (
            <div className="absolute inset-0 bg-ink-50/90 backdrop-blur flex flex-col items-center justify-center p-6 animate-in fade-in duration-500">
              <span className="font-mono text-[11px] tracking-brutal lowercase text-civic-200 mb-4">routing to →</span>
              <p className="text-lg font-mono text-ink-900 mb-8 break-all text-center">{getTargetLink(decodedLink)}</p>
              <a 
                href={getTargetLink(decodedLink).startsWith('http') ? getTargetLink(decodedLink) : `https://${getTargetLink(decodedLink)}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="bg-civic-400 text-ink-50 font-mono text-[12px] tracking-brutal lowercase px-5 py-3 hover:bg-civic-600 transition-colors"
               >
                 visit link ↗
               </a>
            </div>
          )}
        </div>
      </main>

      <Footer left="the official Flutter app does this natively. this web companion allows image upload." right={null} />
    </div>
  );
};

const RitualView = ({ setView }: { setView: (v: string) => void }) => {
  const [timeLeft, setTimeLeft] = useState(getCountdown());

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(getCountdown());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen flex flex-col animate-in fade-in duration-300">
      <Header statusText="03:33 trt" statusColor="ember-200">
        <span className="cursor-pointer hover:text-ink-900" onClick={() => setView('home')}>← qr · democracy</span>
      </Header>
      
      <main className="flex-1 flex flex-col items-center justify-center -mt-16 px-4 text-center">
        <div className="font-mono text-[11px] tracking-brutal lowercase text-ember-200 mb-8">— voting closes in —</div>
        
        <div className="font-mono text-[64px] md:text-[96px] font-medium tracking-tight text-ink-900 tabular-nums leading-none mb-16" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {pad(timeLeft.hours)}:{pad(timeLeft.minutes)}:{pad(timeLeft.seconds)}
        </div>

        <p className="font-mono text-[12px] text-ink-700 max-w-md mb-8">
          voting is open. the ritual closes the cycle at 03:33 turkey time.
        </p>

        <button 
          onClick={() => setView('reveal')}
          className="font-mono text-[11px] lowercase text-ember-200 underline underline-offset-4 hover:text-ember-100 transition-colors"
        >
          preview reveal state →
        </button>
      </main>

      <Footer right="v0.1 · base l2" />
    </div>
  );
};

const RevealView = ({ setView, pollOptions }: { setView: (v: string) => void, pollOptions: PollOption[] }) => {
  const winner = pollOptions[0] || { link: 'fallback.xyz', votes: 0 };
  const totalVotes = pollOptions.reduce((acc, o) => acc + o.votes, 0);
  const runners = pollOptions.slice(1, 4).map(o => ({
    link: o.link,
    votes: o.votes,
    pct: totalVotes > 0 ? ((o.votes / totalVotes) * 100).toFixed(1) : 0
  }));
  const winnerPct = totalVotes > 0 ? ((winner.votes / totalVotes) * 100).toFixed(1) : 0;

  return (
    <div className="min-h-screen flex flex-col animate-in fade-in duration-300">
      <Header statusText="03:33 trt" statusColor="civic-200">
        <span className="cursor-pointer hover:text-ink-900" onClick={() => setView('home')}>← qr · democracy</span>
      </Header>
      
      <main className="flex-1 flex flex-col items-center justify-center -mt-6 px-4">
        <div className="text-center w-full max-w-2xl">
          <div className="font-mono text-[11px] tracking-brutal lowercase text-ember-200 mb-4">— the people have spoken —</div>
          <h1 className="text-[112px] font-medium leading-[0.9] tracking-tighter font-mono tabular-nums text-ink-900">
            03:33:00
          </h1>

          <div className="w-full max-w-2xl mt-12 p-10 rounded-xl border border-civic-400 bg-civic-400/10 relative shadow-[0_0_60px_rgba(55,138,221,0.15)] animate-glow">
            <div className="flex justify-between items-start mb-6">
              <p className="font-mono text-[11px] tracking-brutal lowercase text-civic-200">winning link settled</p>
              <div className="px-2 py-1 border border-civic-400/30 rounded font-mono text-[9px] tracking-widest text-civic-200 lowercase">tx: {MOCK_TX}</div>
            </div>
            <h2 className="font-mono text-4xl font-medium break-all mb-8 text-left text-ink-900">{winner.link}</h2>
            <div className="grid grid-cols-2 gap-12 font-mono text-xs lowercase border-t border-civic-400/20 pt-8 text-left">
              <div>
                <div className="text-ink-700 mb-1">total votes cast</div>
                <div className="text-lg text-ink-900">{winner.votes.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-ink-700 mb-1">agreement reached</div>
                <div className="text-lg text-civic-400">{winnerPct}% consensus</div>
              </div>
            </div>
          </div>

          <div className="w-full max-w-2xl mt-12 grid grid-cols-1 md:grid-cols-2 gap-10 text-left">
            <div className="space-y-6">
              <div>
                <p className="font-mono text-[10px] tracking-brutal lowercase text-ink-600 mb-3">runners-up</p>
                <div className="space-y-4">
                  {runners.map((runner, i) => (
                    <div key={i} className="flex flex-col gap-1.5">
                      <div className="flex justify-between font-mono text-[10px] lowercase">
                        <span>{runner.link}</span>
                        <span className="text-ink-700">{runner.votes.toLocaleString()} votes · {runner.pct}%</span>
                      </div>
                      <div className="h-1 bg-ink-200 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-ink-600 transition-all duration-1000" 
                          style={{ width: `${runner.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            
            <div className="flex flex-col justify-end gap-3">
              <button className="w-full py-4 bg-ember-200 text-ember-900 font-mono text-[12px] tracking-brutal lowercase font-medium transition-transform active:scale-[0.98] hover:bg-ember-100">
                sign & broadcast →
              </button>
              <button className="w-full py-4 border border-ink-300 text-ink-700 font-mono text-[12px] tracking-brutal lowercase hover:border-ink-600 transition-colors">
                share outcome ↗
              </button>
            </div>
          </div>
        </div>
      </main>

      <Footer right="v0.1 · base l2" />
    </div>
  );
};

const NftView = ({ setView }: { setView: (v: string) => void }) => {
  const [mode, setMode] = useState<'public' | 'private'>('public');

  return (
    <div className="min-h-screen flex flex-col animate-in fade-in duration-300">
      <Header statusText={`NFT ${MOCK_NFT.id}`} statusColor="ink-600">
        <span className="cursor-pointer hover:text-ink-900" onClick={() => setView('home')}>← qr · democracy</span>
      </Header>
      
      <main className="flex-1 flex flex-col items-center justify-start mt-6 px-4">
        <div className="w-full max-w-md">
          
          <div className="aspect-square bg-ember-200/[0.1] border border-civic-400 rounded-xl flex items-center justify-center p-8">
            <svg viewBox="0 0 100 100" className="w-full h-full max-w-[200px] text-ink-900" fill="currentColor">
              {/* Minimal mockup of a QR code using squares */}
              <rect width="100" height="100" fill="var(--color-ink-50)" />
              {/* Anchors */}
              <path d="M10 10h20v20H10zM15 15h10v10H15z" />
              <path d="M70 10h20v20H70zM75 15h10v10H75z" />
              <path d="M10 70h20v20H10zM15 75h10v10H15z" />
              {/* Random modules (simulated pattern for aesthetic) */}
              <rect x="40" y="10" width="5" height="5" />
              <rect x="50" y="15" width="10" height="5" />
              <rect x="10" y="40" width="5" height="10" />
              <rect x="20" y="45" width="10" height="5" />
              <rect x="40" y="40" width="20" height="20" fill="var(--color-ember-200)" />
              <rect x="70" y="50" width="10" height="10" />
              <rect x="85" y="40" width="5" height="15" />
              <rect x="45" y="70" width="5" height="5" />
              <rect x="55" y="80" width="10" height="10" />
              <rect x="75" y="75" width="15" height="15" />
              <rect x="35" y="85" width="10" height="5" />
              <rect x="80" y="25" width="5" height="5" />
              <rect x="30" y="25" width="5" height="5" />
              <rect x="60" y="60" width="5" height="5" />
              <rect x="25" y="60" width="5" height="5" />
            </svg>
          </div>

          <div className="flex bg-ink-200 p-1 rounded mt-6 mb-8 font-mono text-[12px] tracking-brutal lowercase">
            <button 
              onClick={() => setMode('private')}
              className={`flex-1 py-2 text-center rounded transition-colors ${mode === 'private' ? 'bg-ember-200 text-ember-900 font-medium' : 'text-ink-600 hover:text-ink-900'}`}
            >
              private
            </button>
            <button 
              onClick={() => setMode('public')}
              className={`flex-1 py-2 text-center rounded transition-colors ${mode === 'public' ? 'bg-ember-200 text-ember-900 font-medium' : 'text-ink-600 hover:text-ink-900'}`}
            >
              public {mode === 'public' && '✓'}
            </button>
          </div>

          {mode === 'public' ? (
            <div className="flex flex-col gap-8 animate-in slide-in-from-bottom-2 duration-300">
              <div>
                <div className="font-mono text-[11px] tracking-brutal lowercase text-civic-200 mb-1">current link</div>
                <div className="font-mono text-2xl font-medium text-ink-900 mb-1">{MOCK_NFT.publicLink}</div>
                <div className="font-mono text-[11px] text-ink-700">set 03:33 today</div>
              </div>

              <div className="border-t border-ink-200 pt-6 flex flex-col gap-1">
                <div className="font-mono text-[12px] text-ink-800 text-ember-200">demand pool: {MOCK_NFT.demandPool} ETH</div>
                <div className="font-mono text-[12px] text-ink-800 mt-2">top suggestion: {MOCK_NFT.topSuggestion.link}</div>
                <div className="font-mono text-[12px] text-ink-800">{MOCK_NFT.topSuggestion.votes} votes so far</div>
              </div>

              <div className="flex flex-col gap-3">
                <button 
                  onClick={() => setView('arena')}
                  className="border border-ink-300 text-ink-900 font-mono text-[12px] tracking-brutal lowercase px-5 py-3 hover:border-ink-600 transition-colors"
                >
                  suggest a link
                </button>
                <button 
                  onClick={() => setView('arena')}
                  className="border border-ink-300 text-ink-900 font-mono text-[12px] tracking-brutal lowercase px-5 py-3 hover:border-ink-600 transition-colors"
                >
                  vote on existing
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-8 animate-in slide-in-from-bottom-2 duration-300">
              <div className="flex flex-col gap-2 font-mono">
                <div className="text-ink-800 text-[14px]">current link: <span className="text-ink-900 font-medium">{MOCK_NFT.privateLink}</span></div>
                <div className="text-ink-800 text-[12px]">owner: {MOCK_NFT.owner}</div>
              </div>
              
              <button 
                onClick={() => alert(`v0.2: Prompt user wallet to sign TX updating link.`)}
                className="self-start bg-ember-200 text-ember-900 font-mono text-[12px] tracking-brutal lowercase px-5 py-3 hover:bg-ember-100 transition-colors"
              >
                change link
              </button>

              <div className="mt-4 p-5 bg-civic-400/[0.05] border border-civic-400 rounded-xl">
                <div className="font-mono text-[12px] text-ink-900 leading-relaxed mb-6">
                  demand pool: <span className="font-medium text-ember-200">{MOCK_NFT.demandPool} ETH</span> from {MOCK_NFT.contributors} contributors
                </div>
                <button className="w-full bg-ember-200 text-ember-900 font-mono text-[12px] tracking-brutal font-medium lowercase px-5 py-3 hover:bg-ember-100 transition-colors">
                  accept buyout & make public →
                </button>
              </div>
            </div>
          )}

        </div>
      </main>
      
      <Footer right="v0.1 · base l2" />
    </div>
  );
};

const ArenaView = ({ setView, pollOptions, setPollOptions }: { setView: (v: string) => void, pollOptions: PollOption[], setPollOptions: (opts: PollOption[]) => void }) => {
  const [suggestion, setSuggestion] = useState('');

  const submitSuggestion = () => {
    if (!suggestion) return;
    const existing = pollOptions.find(o => o.link === suggestion);
    if (existing) {
      alert("This link has already been suggested.");
      return;
    }
    const newOptions = [...pollOptions, { link: suggestion, votes: 1 }];
    newOptions.sort((a, b) => b.votes - a.votes);
    setPollOptions(newOptions);
    setSuggestion('');
  };

  const voteOption = (link: string) => {
    const newOptions = pollOptions.map(o => {
      if (o.link === link) {
        return { ...o, votes: o.votes + 1 };
      }
      return o;
    });
    newOptions.sort((a, b) => b.votes - a.votes);
    setPollOptions(newOptions);
  };

  return (
    <div className="min-h-screen flex flex-col animate-in fade-in duration-300">
      <Header statusText={`NFT ${MOCK_NFT.id} arena`} statusColor="civic-400">
        <span className="cursor-pointer hover:text-ink-900" onClick={() => setView('home')}>← qr · democracy</span>
      </Header>
      
      <main className="flex-1 flex flex-col items-center justify-start mt-8 px-4 w-full">
        <div className="w-full max-w-md">
           <h2 className="font-mono text-3xl font-medium text-ink-900 mb-8 border-b border-ink-200 pb-4">vote arena</h2>
           
           {/* Suggestion Form */}
           <div className="mb-10 p-5 bg-ink-100 border border-ink-200 rounded-xl">
             <div className="font-mono text-[11px] tracking-brutal lowercase text-ink-700 mb-4">suggest a new link</div>
             <div className="flex gap-2">
               <input 
                 type="text" 
                 value={suggestion}
                 onChange={e => setSuggestion(e.target.value)}
                 onKeyDown={e => e.key === 'Enter' && submitSuggestion()}
                 placeholder="e.g. lens.xyz/profile"
                 className="flex-1 bg-transparent border border-ink-300 rounded px-3 py-2 font-mono text-[12px] text-ink-900 focus:outline-none focus:border-ink-600 w-full"
               />
               <button 
                 onClick={submitSuggestion}
                 className="bg-ember-200 text-ember-900 font-mono text-[12px] tracking-brutal lowercase px-4 py-2 hover:bg-ember-100 transition-colors rounded shrink-0"
               >
                 submit
               </button>
             </div>
           </div>

           {/* Live Vote Feed */}
           <div>
             <div className="font-mono text-[11px] tracking-brutal lowercase text-ink-700 mb-4">live vote feed</div>
             <div className="flex flex-col gap-4">
               {pollOptions.map((runner, i) => (
                 <div key={i} className={`flex flex-col gap-3 p-4 border rounded-lg transition-colors group ${i === 0 ? 'border-ember-200 bg-ember-200/5' : 'border-ink-200 hover:border-ink-300'}`}>
                   <div className="flex justify-between font-mono">
                     <span className={`text-[14px] font-medium break-all ${i === 0 ? 'text-ember-900' : 'text-ink-900'}`}>{runner.link} {i === 0 && '(current leader)'}</span>
                     <span className={`text-[12px] whitespace-nowrap ${i === 0 ? 'text-ember-700' : 'text-ink-700'}`}>{runner.votes.toLocaleString()} votes</span>
                   </div>
                   <button 
                      onClick={() => voteOption(runner.link)}
                      className={`self-start border font-mono text-[11px] tracking-brutal lowercase px-3 py-2 mt-1 transition-colors ${i === 0 ? 'border-ember-300 text-ember-900 hover:border-ember-400 group-hover:bg-ember-200/10' : 'border-ink-300 text-ink-900 hover:border-ink-600 group-hover:bg-ink-100'}`}
                   >
                     vote for this
                   </button>
                 </div>
               ))}
             </div>
           </div>

        </div>
      </main>
      
      <Footer right="v0.1 · base l2" />
    </div>
  );
}

// --- APP ROOT ---

export default function App() {
  const [view, setView] = useState('home');

  const [qrDatabases, setQrDatabases] = useState<Record<string, PollOption[]>>(() => {
    try {
      const saved = localStorage.getItem('qrDemocracy_databases');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return {
      'https://qr.democracy/nft/4291': [
        { link: 'vitalik.eth', votes: 1247 },
        { link: 'bridge.aave.com', votes: 203 },
        { link: 'warpcast.com/qr', votes: 89 },
        { link: 'manifold.xyz/qr', votes: 56 },
      ],
    };
  });
  
  const [currentQrId, setCurrentQrId] = useState<string>('https://qr.democracy/nft/4291');

  useEffect(() => {
    localStorage.setItem('qrDemocracy_databases', JSON.stringify(qrDatabases));
  }, [qrDatabases]);

  const pollOptions = qrDatabases[currentQrId] || [{ link: currentQrId, votes: 0 }];

  const setPollOptions = (opts: PollOption[]) => {
    setQrDatabases(prev => ({ ...prev, [currentQrId]: opts }));
  };

  const handleUpload = (id: string) => {
    setCurrentQrId(id);
    if (!qrDatabases[id]) {
        setQrDatabases(prev => ({ ...prev, [id]: [{ link: id, votes: 0 }] }));
    }
  };

  const getTargetLink = (id: string) => {
    const opts = qrDatabases[id];
    if (opts && opts.length > 0) {
      return opts[0].link; // Winner (highest votes)
    }
    return id; // Default link
  };

  return (
    <>
      {view === 'home' && <HomeView setView={setView} />}
      {view === 'upload' && <UploadView setView={setView} onUpload={handleUpload} />}
      {view === 'scan' && <ScanView setView={setView} getTargetLink={getTargetLink} />}
      {view === 'ritual' && <RitualView setView={setView} />}
      {view === 'reveal' && <RevealView setView={setView} pollOptions={pollOptions} />}
      {view === 'nft' && <NftView setView={setView} />}
      {view === 'arena' && <ArenaView setView={setView} pollOptions={pollOptions} setPollOptions={setPollOptions} />}

      {/* Floating View Switcher */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 flex gap-1 p-1 bg-ink-200 border border-ink-300 rounded-lg shadow-2xl z-50 font-mono text-[10px] tracking-widest lowercase">
        {['home', 'upload', 'scan', 'ritual', 'reveal', 'nft', 'arena'].map(v => (
          <button 
            key={v}
            onClick={() => setView(v)}
            className={`px-3 py-1.5 transition-colors ${view === v ? 'text-ember-200 bg-ink-50 rounded border border-ink-300' : 'text-ink-600 hover:text-ink-900'}`}
          >
            {v}
          </button>
        ))}
      </div>
    </>
  );
}
