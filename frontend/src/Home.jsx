import { Camera, Ruler, Utensils, ArrowRight, ShieldCheck, Layers } from 'lucide-react';
import logoLight from './assets/vernier-logo.png';
import logoDark from './assets/vernier-logo-dark.png';

export default function Home({ dark, onStart, onHistory }) {
  const features = [
    {
      icon: Ruler,
      title: 'Object Measurement',
      desc: 'Detect an object from a photo using a reference card or note and estimate its real-world width, height, and 3D depth.',
      upcoming: false,
    },
    {
      icon: Camera,
      title: 'Material-Based Weight',
      desc: 'Combine detected dimensions with material type to estimate object weight.',
      upcoming: true,
    },
    {
      icon: Utensils,
      title: 'Food & Calorie Estimation',
      desc: 'Identify food items and estimate portion size, weight, and approximate calories.',
      upcoming: true,
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 sm:px-8 sm:py-16">

      {/* HERO */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center mb-20">
        <div>
          <span className="inline-flex items-center gap-2 text-xs font-medium text-brand-700 dark:text-brand-300 bg-brand-50 dark:bg-brand-900/30 border border-brand-100 dark:border-brand-800 rounded-full px-3 py-1 mb-5">
            <span className="w-1.5 h-1.5 bg-brand-500 rounded-full"></span>
            AI-Powered Measurement
          </span>

          <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight mb-5 tracking-tight">
            Measure Objects <br />
            Using Your <span className="bg-gradient-to-r from-brand-600 to-violet-600 bg-clip-text text-transparent">Camera</span>
          </h1>

          <p className="text-slate-600 dark:text-slate-400 text-lg mb-8 max-w-md leading-relaxed">
            An AI-powered computer vision platform to measure real-world 2D dimensions
            and 3D depth from a single photo using a reference object.
          </p>

          <div className="flex flex-wrap gap-3">
           <button onClick={onStart} className="btn-primary inline-flex items-center gap-2">
              Start Measuring <ArrowRight className="w-4 h-4" />
            </button>
            <button onClick={onHistory} className="btn-secondary">
              View History
            </button>
          </div>

          <div className="flex items-center gap-6 mt-8 text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-brand-500" /> Reference-calibrated
            </span>
            <span className="flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-brand-500" /> FastSAM + 3D Depth AI
            </span>
          </div>
        </div>

        {/* Right visual — mock with small reference */}
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-br from-brand-500/10 to-violet-500/10 blur-3xl rounded-full"></div>
          <div className="relative card shadow-xl p-3">
            <div className="aspect-video bg-slate-900 dark:bg-black rounded-xl relative overflow-hidden">
              {/* Target = big white box */}
              <div className="absolute left-[20%] top-[25%] w-[55%] h-[45%] border-2 border-white/85 rounded-md">
                <span className="absolute -top-6 left-0 text-[10px] text-white font-mono bg-black/50 px-1.5 py-0.5 rounded">24.6 × 12.3 cm</span>
              </div>
              {/* Reference = small green box */}
              <div className="absolute right-[10%] bottom-[12%] w-[18%] h-[12%] border-2 border-green-400 rounded-md">
                <span className="absolute -top-6 left-0 text-[10px] text-green-300 font-mono bg-black/50 px-1.5 py-0.5 rounded">REF · 8.56 cm</span>
              </div>
            </div>
            <div className="flex items-center justify-between px-2 pt-3">
              <div className="flex items-center gap-2">
                <img src={dark ? logoDark : logoLight} alt="Vernier" className="w-5 h-5 rounded object-contain" />
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Reference-calibrated scan</span>
              </div>
              <span className="text-[10px] bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-full font-medium">Precision 2D Measurement</span>
            </div>
          </div>
        </div>
      </div>

      {/* FEATURES */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-2">What Vernier can do</h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm">Core measurement live now, with more capabilities on the roadmap.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {features.map(({ icon: Icon, title, desc, upcoming }) => (
          <div
            key={title}
            className={`card p-6 hover:border-brand-200 dark:hover:border-brand-700 transition-all ${
              upcoming ? 'opacity-75' : ''
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-brand-500 to-violet-500 flex items-center justify-center shadow-sm">
                <Icon className="w-5 h-5 text-white" />
              </div>
              {upcoming && (
                <span className="px-2.5 py-0.5 text-[10px] font-medium rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/30">
                  Coming Soon
                </span>
              )}
            </div>
            <h3 className="font-semibold mb-1.5">{title}</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}