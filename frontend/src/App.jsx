import { useState, useEffect } from 'react';
import { Moon, Sun } from 'lucide-react';
import Home from './Home';
import Camera from './Camera';
import Dashboard from './Dashboard';
import Auth from './Auth';
import logoLight from './assets/vernier-logo.png';
import logoDark from './assets/vernier-logo-dark.png';
import { API_URL } from './config';
import About from './About';

export default function App() {
  const [page, setPage] = useState('home');
  const [dark, setDark] = useState(() => localStorage.getItem('vernier-dark') === '1');


const [user, setUser] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('vernier-token');
    if (!token) return;
    fetch(`${API_URL}/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) setUser(data.user);
        else localStorage.removeItem('vernier-token');
      })
      .catch(() => {});
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('vernier-token');
    setUser(null);
    setPage('home');
  };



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
          <img 
            src={dark ? logoDark : logoLight}
            alt="Vernier"
            className="w-8 h-8 object-contain" />
          <span className="font-bold tracking-tight">Vernier</span>
        </div>
        <div className="flex gap-6">
          {navBtn('home', 'Home')}
          {navBtn('camera', 'Measure')}
          {navBtn('analytics', 'Analytics')}
          {navBtn('about', 'About')}
        </div>

        <div className="ml-auto flex items-center gap-3">
        {user ? (
            <>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                @{user.username}
              </span>
              <button
                onClick={handleLogout}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Logout
              </button>
            </>
          ) : (
            <button
              onClick={() => setPage('auth')}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
            >
              Login
            </button>
          )}

        <button
            onClick={() => setDark(!dark)}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Toggle theme"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </nav>


      {page === 'home' && (
        <Home
          dark={dark}
          onStart={() => setPage('camera')}
          onHistory={() => setPage('analytics')}
        />
      )}
      {page === 'camera' && <Camera />}
      {page === 'analytics' && <Dashboard />}
      {page === 'about' && <About />}
      {page === 'auth' && (
        <Auth
          onAuthSuccess={(u) => {
            setUser(u);
            setPage('camera');
          }}
        />
      )}
      </div>
  );
}