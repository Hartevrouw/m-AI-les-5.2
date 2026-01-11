
import React, { useState } from 'react';
import { LogoFull, COLORS } from '../constants';

const Header: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <header className="bg-[#663366] border-b border-[#552255] shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        <LogoFull />
        
        <nav className="relative">
          <button 
            onClick={() => setIsOpen(!isOpen)}
            className="text-white font-medium hover:text-[#fdf6ec] flex items-center gap-1 transition-colors"
          >
            Bronnen
            <svg className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {isOpen && (
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-xl py-1 border border-gray-100 animate-in fade-in zoom-in duration-200">
              <a href="https://www.slo.nl/sectoren/po/kerndoelen/" target="_blank" rel="noopener noreferrer" className="block px-4 py-2 text-sm text-[#663366] hover:bg-[#fdf6ec]">Kerndoelen SLO</a>
              <a href="#" className="block px-4 py-2 text-sm text-[#663366] hover:bg-[#fdf6ec]">Ontwerpsteun</a>
              <a href="#" className="block px-4 py-2 text-sm text-[#663366] hover:bg-[#fdf6ec]">Bijlages</a>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Header;
