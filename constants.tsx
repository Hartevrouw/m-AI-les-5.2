
import React from 'react';

export const COLORS = {
  primary: '#663366',
  accent: '#FFEBCC',
  teal: '#67B5B8',
  white: '#FFFFFF',
  black: '#000000',
  gray: '#666666',
  beige: '#fdf6ec'
};

export const LogoIcon = ({ className = "w-10 h-10" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 100 140" fill="none" xmlns="http://www.w3.org/2000/svg">
    {/* Lightbulb shape with gears and pencil tip based on provided image */}
    <path d="M50 10C30 10 15 25 15 45C15 60 25 75 35 85V105H65V85C75 75 85 60 85 45C85 25 70 10 50 10Z" fill="#fdf6ec" stroke="#663366" strokeWidth="2"/>
    <rect x="35" y="105" width="30" height="5" fill="#fdf6ec" stroke="#663366" strokeWidth="2"/>
    <rect x="35" y="112" width="30" height="5" fill="#fdf6ec" stroke="#663366" strokeWidth="2"/>
    <rect x="35" y="119" width="30" height="5" fill="#fdf6ec" stroke="#663366" strokeWidth="2"/>
    <path d="M35 124L50 150L65 124H35Z" fill="#fdf6ec" stroke="#663366" strokeWidth="2"/>
    
    {/* Gear Left */}
    <circle cx="38" cy="45" r="10" stroke="#663366" strokeWidth="3" strokeDasharray="4 2"/>
    {/* Gear Right */}
    <circle cx="62" cy="45" r="10" stroke="#663366" strokeWidth="3" strokeDasharray="4 2"/>
  </svg>
);

export const LogoFull = () => (
  <div className="flex items-center gap-3">
    <div className="bg-[#fdf6ec] p-1.5 rounded-lg shadow-sm">
      <LogoIcon className="w-10 h-12" />
    </div>
    <div className="flex flex-col">
      <span className="text-2xl font-bold text-white leading-tight">m-AI-les</span>
      <span className="text-[10px] italic font-light lowercase text-[#fdf6ec] leading-none">
        jouw sparring partner bij het voorbereiden van je les
      </span>
    </div>
  </div>
);
