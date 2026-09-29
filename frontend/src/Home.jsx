import { Camera, Ruler, Utensils, ArrowRight, ShieldCheck, Zap } from 'lucide-react';
import logo from './assets/vernier-logo.png';

export default function Home({ onStart }) {
  return (
    <div className="max-w-6xl mx-auto px-8 py-16">

      {/* HERO */}
      <div className="grid grid-cols-2 gap-12 items-center mb-20">
        <div>
          <span className="inline-flex items-center gap-2 text-xs font-medium text-brand-700 bg-brand-50 border border-brand-100 rounded-full px-3 py-1 mb-5">
            <span className="w-1.5 h-1.5 bg-brand-500 rounded-full"></span>
            AI-Powered Measurement
          </span>

          <h1 className="text-5xl font-extrabold text-slate-900 leading-tight mb-5 tracking-tight">
            Measure Objects <br />
            Using Your <span className="bg-gradient-to-r from-brand-600 to-violet-600 bg-clip-text text-transparent">Camera</span>
          </h1>

          <p className="text-slate-600 text-lg mb-8 max-w-md leading-relaxed">
            An AI-powered computer vision platform to measure real-world objects,
            estimate weight from material, and analyze food — all from your device camera.
          </p>

          <div className="flex gap-3">
            <button onClick={onStart} className="btn-primary inline-flex items-center gap-2">
              Start Measuring <ArrowRight className="w-4 h-4" />
            </button>
            <button className="btn-secondary">View History</button>
          </div>

          <div className="flex items-center gap-6 mt-8 text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-brand-500" /> 95%+ accuracy
            </span>
            <span className="flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-brand-500" /> Works offline
            </span>
          </div>
        </div>

        {/* Right visual — mock camera panel */}
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-br from-brand-500/10 to-violet-500/10 blur-3xl rounded-full"></div>
          <div className="relative bg-white border border-slate-200 rounded-2xl shadow-xl p-3">
            <div className="aspect-video bg-slate-900 rounded-xl relative overflow-hidden flex items-center justify-center">
              <div className="absolute inset-6 border-2 border-green-400/70 rounded-lg"></div>
              <div className="absolute inset-12 border-2 border-white/70 rounded-lg"></div>
              <div className="absolute bottom-3 left-3 text-[10px] text-green-300 font-mono">REF · 8.56 cm</div>
              <div className="absolute top-3 right-3 text-[10px] text-white font-mono bg-black/40 px-2 py-0.5 rounded">24.6 × 12.3 cm</div>
            </div>
            <div className="flex items-center justify-between px-2 pt-3">
              <div className="flex items-center gap-2">
                <img src={logo} alt="" className="w-5 h-5" />
                <span className="text-xs font-medium text-slate-600">Live detection</span>
              </div>
              <span className="text-[10px] bg-green-50 text-green-700 px-2 py-0.5 rounded-full font-medium">● LIVE</span>
            </div>
          </div>
        </div>
      </div>

      {/* FEATURES */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">What Vernier can do</h2>
        <p className="text-slate-500 text-sm">Three core capabilities, one unified platform.</p>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {[
          { icon: Ruler,     title: 'Object Measurement',        desc: 'Detect an object via camera and estimate real-world dimensions with 95%+ accuracy.' },
          { icon: Camera,    title: 'Material-Based Weight',     desc: 'Combine detected dimensions with material type to estimate object weight.' },
          { icon: Utensils,  title: 'Food & Calorie Estimation', desc: 'Identify food items and estimate portion size, weight, and approximate calories.' },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="bg-white border border-slate-200 rounded-2xl p-6 hover:border-brand-200 hover:shadow-md transition-all">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-brand-500 to-violet-500 flex items-center justify-center mb-4 shadow-sm">
              <Icon className="w-5 h-5 text-white" />
            </div>
            <h3 className="font-semibold text-slate-900 mb-1.5">{title}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}