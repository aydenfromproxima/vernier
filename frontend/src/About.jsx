import { useState } from 'react';
import { Code2, Lightbulb, Mail, Send, CheckCircle2, Layers } from 'lucide-react';

export default function About() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const CONTACT_EMAIL = 'aydenviper@gmail.com';

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;

    const subject = encodeURIComponent(`Vernier Inquiry from ${name}`);
    const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${message}`);
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
    setSent(true);
    setName('');
    setEmail('');
    setMessage('');
  };

  const techStack = [
    'FastSAM-s',
    'Depth-Anything-V2',
    'YOLO11',
    'OpenCV (Homography)',
    'Python & Flask',
    'React & Tailwind',
    'MongoDB & JWT',
  ];

  return (
    <div className="max-w-5xl mx-auto px-6 py-12 space-y-12">

      {/* ABOUT VERNIER */}
      <section className="space-y-4">
        <span className="inline-flex items-center gap-2 text-xs font-medium text-brand-700 dark:text-brand-300 bg-brand-50 dark:bg-brand-900/30 border border-brand-100 dark:border-brand-800 rounded-full px-3 py-1">
          <Layers className="w-3.5 h-3.5" /> About Vernier
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Precision 2D & 3D Measurement from a Single Photo
        </h1>
        <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base leading-relaxed max-w-3xl">
          Vernier is an AI-powered computer vision platform that turns any standard camera into a
          smart measuring tool. By combining class-agnostic segmentation, guarded perspective
          correction (homography), and monocular 3D depth estimation, it calculates real-world
          dimensions using everyday reference objects.
        </p>

        <div className="flex flex-wrap gap-2 pt-2">
          {techStack.map((tech) => (
            <span
              key={tech}
              className="px-3 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
            >
              {tech}
            </span>
          ))}
        </div>
      </section>

      {/* TEAM SECTION */}
      <section className="space-y-5">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Built By</h2>
          <p className="text-xs text-slate-500 mt-1">The team behind Vernier</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Tej */}
          <div className="card p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center shadow-sm">
                  <Code2 className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Tej Pratap Arya
                  </h3>
                  <p className="text-xs font-medium text-indigo-500 dark:text-indigo-400">
                    AI Pipeline & Full-Stack Architecture
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                Engineered the computer vision and 3D depth estimation pipeline, backend APIs,
                authentication system, and cloud deployment infrastructure powering Vernier.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                'FastSAM & Depth AI',
                'Homography & CV',
                'Flask & MongoDB',
                'System Architecture',
              ].map((role) => (
                <span
                  key={role}
                  className="px-2.5 py-0.5 rounded-md text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  {role}
                </span>
              ))}
            </div>
          </div>

          {/* Partner */}
          <div className="card p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center shadow-sm">
                  <Lightbulb className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Arkshi Sharma
                  </h3>
                  <p className="text-xs font-medium text-violet-500 dark:text-violet-400">
                    Product Vision, Research & Experience
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                Conceived the core idea behind Vernier and shaped the product direction,
                real-world use cases, interface flow, and end-to-end usability testing.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                'Product Ideation',
                'Use-Case Research',
                'UI/UX Direction',
                'Testing & QA',
              ].map((role) => (
                <span
                  key={role}
                  className="px-2.5 py-0.5 rounded-md text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  {role}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CONTACT BOX */}
      <section className="card p-6 sm:p-8">
        <div className="flex items-center gap-2.5 mb-2">
          <Mail className="w-5 h-5 text-indigo-500" />
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Get in Touch</h2>
        </div>
        <p className="text-xs text-slate-500 mb-6">
          Have feedback, a collaboration idea, or questions about Vernier? Drop a message below.
        </p>

        {sent && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            Your email client has been opened with the message. Thanks for reaching out!
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Your Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                className="w-full border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Your Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-500 mb-1">Message</label>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your message here..."
              className="w-full border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white resize-none"
            />
          </div>

          <button type="submit" className="btn-primary inline-flex items-center gap-2">
            Send Message <Send className="w-4 h-4" />
          </button>
        </form>
      </section>
    </div>
  );
}