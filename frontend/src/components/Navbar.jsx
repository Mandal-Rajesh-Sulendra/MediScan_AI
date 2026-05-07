import React from 'react';
import { Link } from 'react-router-dom';
import { Activity } from 'lucide-react';

const Navbar = () => {
  return (
    <nav className="bg-white/80 backdrop-blur-md sticky top-0 z-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <Link to="/" className="flex items-center gap-2">
            <div className="bg-medical-500 p-2 rounded-lg text-white">
              <Activity size={24} />
            </div>
            <span className="text-xl font-bold text-slate-800 tracking-tight">MediScan <span className="text-medical-500">AI</span></span>
          </Link>

          <div className="hidden md:flex space-x-8 items-center">
            <Link to="/" className="text-slate-600 hover:text-medical-600 font-medium transition-colors">Home</Link>
            <Link to="/upload" className="text-slate-600 hover:text-medical-600 font-medium transition-colors">Scan Prescription</Link>


          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
