import { useState } from 'react';
import Home from './Home';
import Camera from './Camera';

export default function App() {
  const [page, setPage] = useState('home');
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 px-6 py-3 flex gap-6">
        <button onClick={() => setPage('home')} className={page === 'home' ? 'font-semibold text-blue-600' : 'text-gray-600'}>Home</button>
        <button onClick={() => setPage('camera')} className={page === 'camera' ? 'font-semibold text-blue-600' : 'text-gray-600'}>Measure</button>
      </nav>
      {page === 'home' ? <Home onStart={() => setPage('camera')} /> : <Camera />}
    </div>
  );
}