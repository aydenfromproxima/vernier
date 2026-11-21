import { useState, useEffect } from 'react';
import { Moon, Sun } from 'lucide-react';
import Home from './Home';
import Camera from './Camera';
import Dashboard from './Dashboard';
import logo from './assets/vernier-logo.png';

export default function App() {
  const [page, setPage] = useState('home');
  const [dark, setDark] = useState(() => localStorage.getItem('vernier-dark') === '1');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('vernier-dark', dark ? '1' : '0');
  }, [dark]);

  const navBtn = (id, label) => (
    <button
      onClick={() => setPage(id)}
      className={`relative text-sm font-medium transition-colors ${
        page === id ? 'text-brand-600 dark:text-brand-400' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
      }`}
    >
      {label}
      {page === id && (
        <span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-gradient-to-r from-brand-500 to-violet-500 rounded-full" />
      )}
    </button>
  );

  return (
    <div className="min-h-screen">
      <nav className="bg-white/80 dark:bg-slate-950/70 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-6 py-3 flex items-center gap-8 sticky top-0 z-20">
        <div className="flex items-center gap-2.5">
          <img src={logo} alt="Vernier" className="w-8 h-8 object-contain" />
          <span className="font-bold tracking-tight">Vernier</span>
        </div>
        <div className="flex gap-6">
          {navBtn('home', 'Home')}
          {navBtn('camera', 'Measure')}
          {navBtn('analytics', 'Analytics')}
        </div>
        <button
          onClick={() => setDark(!dark)}
          className="ml-auto p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          title="Toggle theme"
        >
          {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </nav>

      {page === 'home' && <Home onStart={() => setPage('camera')} />}
      {page === 'camera' && <Camera />}
      {page === 'analytics' && <Dashboard />}
    </div>
  );
}