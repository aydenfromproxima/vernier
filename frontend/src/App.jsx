import { useState } from 'react';
import Home from './Home';
import Camera from './Camera';
import logo from './assets/vernier-logo.png';

export default function App() {
  const [page, setPage] = useState('home');

  const navBtn = (id, label) => (
    <button
      onClick={() => setPage(id)}
      className={`relative text-sm font-medium transition-colors ${
        page === id ? 'text-brand-600' : 'text-slate-600 hover:text-slate-900'
      }`}
    >
      {label}
      {page === id && (
        <span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-gradient-to-r from-brand-500 to-violet-500 rounded-full" />
      )}
    </button>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white/80 backdrop-blur border-b border-slate-200 px-6 py-3 flex items-center gap-8 sticky top-0 z-10">
        <div className="flex items-center gap-2.5">
          <img src={logo} alt="Vernier" className="w-8 h-8 object-contain" />
          <span className="font-bold text-slate-900 tracking-tight">Vernier</span>
        </div>
        <div className="flex gap-6">
          {navBtn('home', 'Home')}
          {navBtn('camera', 'Measure')}
        </div>
      </nav>

      {page === 'home' ? <Home onStart={() => setPage('camera')} /> : <Camera />}
    </div>
  );
}