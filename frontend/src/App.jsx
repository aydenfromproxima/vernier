import { useState, useEffect } from 'react';
import { Sun, Moon, Menu, X } from 'lucide-react';
import Home from './Home';
import Camera from './Camera';
import Dashboard from './Dashboard';
import Auth from './Auth';
import About from './About';
import logoLight from './assets/vernier-logo.png';
import logoDark from './assets/vernier-logo-dark.png';
import { API_URL } from './config';

const NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'camera', label: 'Measure' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'about', label: 'About' },
];

export default function App() {
  const [page, setPage] = useState('home');
  const [dark, setDark] = useState(() => localStorage.getItem('vernier-dark') === '1');
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState(null);

  const navigate = (target) => {
    setPage(target);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('vernier-dark', dark ? '1' : '0');
  }, [dark]);

  // Lock background scroll while side drawer is open
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const handleLogout = () => {
    localStorage.removeItem('vernier-token');
    setUser(null);
    navigate('home');
  };

  const toggleTheme = (e) => {
    const nextDark = !dark;

    if (!document.startViewTransition) {
      setDark(nextDark);
      return;
    }

    const x = e.clientX;
    const y = e.clientY;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = document.startViewTransition(() => {
      document.documentElement.classList.toggle('dark', nextDark);
      setDark(nextDark);
    });

    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 500,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    });
  };

  return (
    <div className="min-h-screen">
      {/* TOP NAVBAR */}
      <nav className="sticky top-0 z-40 backdrop-blur-md bg-white/80 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800">
        <div className="w-full px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <button
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 shrink-0"
          >
            <img
              src={dark ? logoDark : logoLight}
              alt="Vernier"
              className="w-8 h-8 object-contain rounded"
            />
            <span className="font-bold tracking-tight text-base">Vernier</span>
          </button>

          {/* Desktop Nav Links */}
          <div className="hidden md:flex items-center gap-6 text-sm">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`relative transition-colors ${
                  page === item.id
                    ? 'text-indigo-500 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-indigo-500'
                }`}
              >
                {item.label}
                {page === item.id && (
                  <span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-gradient-to-r from-brand-500 to-violet-500 rounded-full" />
                )}
              </button>
            ))}
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <div className="hidden sm:flex items-center gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  @{user.username}
                </span>
                <button
                  onClick={handleLogout}
                  className="px-2.5 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Logout
                </button>
              </div>
            ) : (
              <button
                onClick={() => navigate('auth')}
                className="hidden sm:inline-flex px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
              >
                Login
              </button>
            )}

            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 transition-all duration-300 active:scale-90"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              className="md:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </nav>

      {/* MOBILE SLIDE-IN SIDE DRAWER */}
      <div
        className={`fixed inset-0 z-50 md:hidden transition-opacity duration-300 ${
          menuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Blurred Backdrop */}
        <div
          onClick={() => setMenuOpen(false)}
          className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
        />

        {/* Slide-in Panel */}
        <aside
          className={`absolute top-0 right-0 h-full w-72 max-w-[82vw] bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col justify-between p-5 transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            menuOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div>
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <img
                  src={dark ? logoDark : logoLight}
                  alt="Vernier"
                  className="w-7 h-7 object-contain rounded"
                />
                <span className="font-bold tracking-tight text-base">Vernier</span>
              </div>
              <button
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1.5">
              {NAV_ITEMS.map((item, idx) => (
                <button
                  key={item.id}
                  onClick={() => navigate(item.id)}
                  style={{ transitionDelay: menuOpen ? `${idx * 40}ms` : '0ms' }}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 ${
                    menuOpen ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'
                  } ${
                    page === item.id
                      ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/25'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            {user ? (
              <div className="flex items-center justify-between gap-2">
                <div className="truncate">
                  <p className="text-[11px] text-slate-400">Signed in as</p>
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                    @{user.username}
                  </p>
                </div>
                <button
                  onClick={handleLogout}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                >
                  Logout
                </button>
              </div>
            ) : (
              <button
                onClick={() => navigate('auth')}
                className="w-full py-2.5 text-xs font-semibold rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
              >
                Login / Sign Up
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* PAGES */}
      <main key={page} className="animate-page-enter">
        {page === 'home' && (
          <Home
            dark={dark}
            onStart={() => navigate('camera')}
            onHistory={() => navigate('analytics')}
          />
        )}
        {page === 'camera' && <Camera />}
        {page === 'analytics' && <Dashboard />}
        {page === 'about' && <About />}
        {page === 'auth' && (
          <Auth
            onAuthSuccess={(u) => {
              setUser(u);
              navigate('camera');
            }}
          />
        )}
      </main>
    </div>
  );
}