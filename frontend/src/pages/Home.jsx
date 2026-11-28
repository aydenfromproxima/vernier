import { Camera, Ruler, Utensils, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import Card from '../components/ui/Card';
import logoLight from './assets/vernier-logo.png';
import logoDark from './assets/vernier-logo-dark.png';

const features = [
  { icon: Ruler,     title: 'Object Measurement',        desc: 'Estimate real-world dimensions using your camera.' },
  { icon: Camera,    title: 'Material-Based Weight',     desc: 'Combine dimensions with material type for weight estimation.' },
  { icon: Utensils,  title: 'Food & Calorie Estimation', desc: 'Detect food portions and estimate approximate calories.' },
];

export default function Home({ dark, onStart, onHistory }) {
  return (
    <Layout>
      <section className="bg-white rounded-2xl border border-gray-200 p-10 mb-8">
        <h1 className="text-4xl font-bold text-gray-900 mb-3 max-w-2xl">
          Measure Objects Using Your Camera
        </h1>
        <p className="text-gray-600 max-w-2xl mb-6">
          An AI-powered computer vision platform to measure real-world 2D dimensions and 3D depth from a single photo using a reference object.
        </p>
        <div className="flex gap-3">
          <Link to="/measure" className="btn-primary inline-flex items-center gap-2">
            Start Measuring <ArrowRight className="w-4 h-4" />
          </Link>
          <Link to="/history" className="btn-secondary inline-flex items-center gap-2">
            View History
          </Link>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-6">
        {features.map(({ icon: Icon, title, desc }) => (
          <Card key={title}>
            <div className="w-10 h-10 rounded-lg bg-brand-50 flex items-center justify-center mb-4">
              <Icon className="w-5 h-5 text-brand-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-1">{title}</h3>
            <p className="text-sm text-gray-600">{desc}</p>
          </Card>
        ))}
      </div>
    </Layout>
  );
}