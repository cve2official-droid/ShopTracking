import React from 'react';

export interface BranchLogoProps {
  branchCode: string; // CMA, CMI, CRI, LPG, NKW, PNL
  variant?: 'badge' | 'card' | 'banner' | 'icon' | 'inline' | 'circle';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showCodeOverlay?: boolean;
}

export const BranchLogo: React.FC<BranchLogoProps> = ({
  branchCode,
  variant = 'badge',
  size = 'md',
  className = '',
}) => {
  const codeUpper = (branchCode || '').toUpperCase();

  // Mapping of Branch Code with solid colors and clean minimal typography
  const logoDataMap: Record<
    string,
    { line1: string; line2: string; line3?: string; solidBg: string; textClass: string; tagTh: string }
  > = {
    CMA: {
      line1: 'CENTRAL',
      line2: 'AIRPORT',
      line3: 'CHIANGMAI',
      solidBg: '#e11d48', // Solid Rose/Pink
      textClass: 'text-white',
      tagTh: 'เชียงใหม่ แอร์พอร์ต',
    },
    CMI: {
      line1: 'CENTRAL',
      line2: 'CHIANGMAI',
      solidBg: '#0284c7', // Solid Cyan/Sky Blue
      textClass: 'text-white',
      tagTh: 'เชียงใหม่',
    },
    CRI: {
      line1: 'CENTRAL',
      line2: 'CHIANGRAI',
      solidBg: '#059669', // Solid Emerald Green
      textClass: 'text-white',
      tagTh: 'เชียงราย',
    },
    LPG: {
      line1: 'CENTRAL',
      line2: 'LAMPANG',
      solidBg: '#65a30d', // Solid Lime Green
      textClass: 'text-white',
      tagTh: 'ลำปาง',
    },
    NKW: {
      line1: 'CENTRAL',
      line2: 'NAKHON SAWAN',
      solidBg: '#ea580c', // Solid Orange
      textClass: 'text-white',
      tagTh: 'นครสวรรค์',
    },
    PNL: {
      line1: 'CENTRAL',
      line2: 'PHITSANULOK',
      solidBg: '#9333ea', // Solid Purple/Fuchsia
      textClass: 'text-white',
      tagTh: 'พิษณุโลก',
    },
  };

  const info = logoDataMap[codeUpper] || {
    line1: 'CENTRAL',
    line2: codeUpper,
    line3: undefined,
    solidBg: '#1e3a8a',
    textClass: 'text-white',
    tagTh: codeUpper,
  };

  // Dimensions based on size
  const sizeMap = {
    xs: { 
      box: 'w-7 h-7 min-w-[28px]', 
      textL1: 'text-[5px] leading-tight', 
      textL2: 'text-[6px] font-black leading-none tracking-tight', 
      textL3: 'text-[4.5px] leading-none',
      p: 'p-0.5',
      rounded: 'rounded-md'
    },
    sm: { 
      box: 'w-10 h-10 min-w-[40px]', 
      textL1: 'text-[7px] leading-tight font-bold tracking-widest', 
      textL2: 'text-[8px] font-black leading-tight tracking-wider', 
      textL3: 'text-[6px] leading-none',
      p: 'p-1',
      rounded: 'rounded-lg'
    },
    md: { 
      box: 'w-14 h-14 min-w-[56px]', 
      textL1: 'text-[8px] font-bold tracking-[0.2em]', 
      textL2: 'text-[10px] font-black leading-tight tracking-wider', 
      textL3: 'text-[7px] leading-none tracking-wide',
      p: 'p-1.5',
      rounded: 'rounded-xl'
    },
    lg: { 
      box: 'w-20 h-20 min-w-[80px]', 
      textL1: 'text-[10px] font-bold tracking-[0.25em]', 
      textL2: 'text-[13px] font-black leading-tight tracking-widest', 
      textL3: 'text-[9px] leading-tight tracking-wider',
      p: 'p-2',
      rounded: 'rounded-xl'
    },
    xl: { 
      box: 'w-28 h-28 min-w-[112px]', 
      textL1: 'text-[12px] font-bold tracking-[0.3em]', 
      textL2: 'text-[16px] font-black leading-tight tracking-widest', 
      textL3: 'text-[11px] leading-tight tracking-wider',
      p: 'p-3',
      rounded: 'rounded-2xl'
    },
  };

  const s = sizeMap[size] || sizeMap.md;

  // Circle avatar variant (Circular logo badge with crisp typography and ring)
  if (variant === 'circle') {
    return (
      <div
        className={`relative flex flex-col items-center justify-center shrink-0 rounded-full shadow-md overflow-hidden select-none font-sans text-center aspect-square border-2 border-white/30 ${s.box} ${s.p} ${info.textClass} ${className}`}
        style={{ backgroundColor: info.solidBg }}
        title={`โลโก้สาขา CENTRAL ${info.line2} (${codeUpper})`}
      >
        <div className="flex flex-col items-center justify-center w-full h-full uppercase scale-95">
          <span className={`${s.textL1} opacity-90 font-bold tracking-tight`}>
            {info.line1}
          </span>
          <span className={`${s.textL2} my-0.5 tracking-tighter`}>
            {info.line2}
          </span>
          {info.line3 && (
            <span className={`${s.textL3} opacity-85 font-semibold tracking-tight`}>
              {info.line3}
            </span>
          )}
        </div>
      </div>
    );
  }

  // Icon / Badge variant (Clean solid background box with minimal typography)
  if (variant === 'icon' || variant === 'badge') {
    return (
      <div
        className={`relative flex flex-col items-center justify-center shrink-0 shadow-sm overflow-hidden select-none font-sans text-center ${s.box} ${s.p} ${s.rounded} ${info.textClass} ${className}`}
        style={{ backgroundColor: info.solidBg }}
        title={`โลโก้สาขา CENTRAL ${info.line2} (${codeUpper})`}
      >
        <div className="flex flex-col items-center justify-center w-full h-full uppercase">
          <span className={`${s.textL1} opacity-90 font-bold`}>
            {info.line1}
          </span>
          <span className={`${s.textL2} my-0.5`}>
            {info.line2}
          </span>
          {info.line3 && (
            <span className={`${s.textL3} opacity-80 font-semibold`}>
              {info.line3}
            </span>
          )}
        </div>
      </div>
    );
  }

  // Banner variant (Solid background horizontal banner)
  if (variant === 'banner') {
    return (
      <div
        className={`flex items-center space-x-3 rounded-2xl p-3 shadow-md ${info.textClass} ${className}`}
        style={{ backgroundColor: info.solidBg }}
      >
        <div className="flex flex-col items-start leading-none uppercase select-none px-2 py-1">
          <span className="text-[10px] font-bold tracking-[0.25em] opacity-90">
            {info.line1}
          </span>
          <span className="text-sm font-black tracking-wider my-0.5">
            {info.line2}
          </span>
          {info.line3 && (
            <span className="text-[9px] font-semibold opacity-80">
              {info.line3}
            </span>
          )}
        </div>

        <div className="h-8 w-px bg-white/25" />

        <div className="flex flex-col">
          <span className="text-xs font-black flex items-center gap-1.5">
            <span>สาขา{info.tagTh}</span>
            <span className="px-1.5 py-0.5 rounded bg-white/20 text-white font-mono text-[10px] font-black">
              {codeUpper}
            </span>
          </span>
          <span className="text-[10px] text-white/80 font-medium">Central Pattana Public Company Limited</span>
        </div>
      </div>
    );
  }

  // Card view variant (Large display logo graphic box with solid background)
  if (variant === 'card') {
    return (
      <div
        className={`relative w-full aspect-[21/9] rounded-2xl flex flex-col items-center justify-center p-4 overflow-hidden shadow-md ${info.textClass} ${className}`}
        style={{ backgroundColor: info.solidBg }}
      >
        <div className="relative z-10 flex flex-col items-center justify-center text-center font-sans uppercase select-none">
          <span className="text-xs font-bold tracking-[0.3em] opacity-90 mb-1">
            {info.line1}
          </span>
          <span className="text-lg md:text-xl font-black tracking-wider">
            {info.line2}
          </span>
          {info.line3 && (
            <span className="text-xs font-semibold opacity-85 mt-1 tracking-widest">
              {info.line3}
            </span>
          )}
        </div>

        <div className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-lg bg-black/20 text-white text-[10px] font-mono font-black">
          {codeUpper}
        </div>
      </div>
    );
  }

  // Default inline tag (Solid minimal pill)
  return (
    <div 
      className={`inline-flex items-center space-x-1.5 px-2 py-0.5 rounded-lg text-xs font-sans tracking-wide shadow-sm ${info.textClass} ${className}`}
      style={{ backgroundColor: info.solidBg }}
    >
      <span className="font-extrabold">{info.line1} {info.line2}</span>
      <span className="text-[10px] font-mono font-black px-1 rounded bg-black/20 text-white">{codeUpper}</span>
    </div>
  );
};
