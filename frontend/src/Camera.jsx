import { useRef, useState, useEffect } from 'react';
import useOpenCV from './lib/useOpenCV';
import { detectQuads } from './lib/detectRect';

const COMMON_REFERENCES = [
  { name: 'Credit Card (default)', w: 8.56, h: 5.398 },
  { name: 'A4 Paper',              w: 29.7, h: 21.0 },
  { name: 'US Dollar Bill',        w: 15.6, h: 6.63 },
  { name: '₹10 Note (old)',        w: 13.7, h: 6.3 },
  { name: '₹20 Note (old)',        w: 14.7, h: 6.3 },
  { name: '₹50 Note (old)',        w: 14.7, h: 7.3 },
  { name: '₹100 Note (old)',       w: 15.7, h: 7.3 },
  { name: '₹500 Note (old)',       w: 15.7, h: 7.3 },
  { name: '₹2000 Note (old)',      w: 16.6, h: 6.6 },
  { name: '₹10 Note (new)',        w: 12.3, h: 6.3 },
  { name: '₹20 Note (new)',        w: 12.9, h: 6.3 },
  { name: '₹50 Note (new)',        w: 13.5, h: 6.6 },
  { name: '₹100 Note (new)',       w: 14.2, h: 6.6 },
  { name: '₹200 Note (new)',       w: 14.6, h: 6.6 },
  { name: '₹500 Note (new)',       w: 15.0, h: 6.6 },
  { name: '₹2000 Note (new)',      w: 16.6, h: 6.6 },
  { name: '15 cm Ruler',           w: 15.0, h: 2.5 },
  { name: 'CD / DVD',              w: 12.0, h: 12.0 },
  { name: 'Custom (enter below)',  w: 0,    h: 0 },
];

export default function Camera() {
  const cvReady = useOpenCV();
  const videoRef = useRef(null);
  const overlayRef = useRef(null);
  const captureCanvasRef = useRef(null);
  const fileInputRef = useRef(null);

  const [mode, setMode] = useState('reference');
  const [inputMethod, setInputMethod] = useState('camera');
  const [streaming, setStreaming] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([]);

  const [refChoice, setRefChoice] = useState('Credit Card (default)');
  const [customW, setCustomW] = useState('');
  const [customH, setCustomH] = useState('');
  const [description, setDescription] = useState('');

  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);

  const selectedRef = COMMON_REFERENCES.find((r) => r.name === refChoice);
  const isCustom = refChoice === 'Custom (enter below)';

  const getRefDimensions = () => {
    if (isCustom) {
      const w = parseFloat(customW), h = parseFloat(customH);
      if (!w || !h) return null;
      return { w, h };
    }
    return { w: selectedRef.w, h: selectedRef.h };
  };

  // --- Camera control ---
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: 1280, height: 720 },
      });
      videoRef.current.srcObject = stream;
      videoRef.current.onloadedmetadata = () => {
        overlayRef.current.width = videoRef.current.videoWidth;
        overlayRef.current.height = videoRef.current.videoHeight;
      };
      setStreaming(true);
    } catch (e) { alert('Camera error: ' + e.message); }
  };

  // --- Live detection loop ---
  useEffect(() => {
    if (!streaming || !cvReady) return;

    let stop = false;
    const tmp = document.createElement('canvas');
    const tmpCtx = tmp.getContext('2d');

    const loop = () => {
      if (stop) return;
      const video = videoRef.current;
      const overlay = overlayRef.current;
      if (!video || !overlay || video.readyState < 2) {
        setTimeout(loop, 200); return;
      }

      // Downsample for speed
      const W = 320, H = Math.round((video.videoHeight / video.videoWidth) * 320);
      tmp.width = W; tmp.height = H;
      tmpCtx.drawImage(video, 0, 0, W, H);

      const src = window.cv.imread(tmp);
      const quads = detectQuads(window.cv, src);
      src.delete();

      // Clear overlay
      const ctx = overlay.getContext('2d');
      ctx.clearRect(0, 0, overlay.width, overlay.height);

      if (quads.length > 0) {
        // Sort by area desc
        quads.sort((a, b) => b.area - a.area);
        const scaleX = overlay.width / W;
        const scaleY = overlay.height / H;

        // Largest = target (white), next = reference (green). If only one, treat as target.
        const target = quads[0];
        const ref = quads[1];

        const drawQuad = (quad, color, label) => {
          ctx.beginPath();
          const [p0, p1, p2, p3] = quad.pts;
          ctx.moveTo(p0[0] * scaleX, p0[1] * scaleY);
          ctx.lineTo(p1[0] * scaleX, p1[1] * scaleY);
          ctx.lineTo(p2[0] * scaleX, p2[1] * scaleY);
          ctx.lineTo(p3[0] * scaleX, p3[1] * scaleY);
          ctx.closePath();
          ctx.strokeStyle = color;
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.fillStyle = color;
          ctx.font = 'bold 14px Inter, sans-serif';
          ctx.fillText(label, p0[0] * scaleX + 6, p0[1] * scaleY - 6);
        };

        if (target) drawQuad(target, '#ffffff', 'Target');
        if (ref)    drawQuad(ref, '#22c55e', 'Reference');
      }

      setTimeout(loop, 150); // ~6-7 FPS detection
    };

    loop();
    return () => { stop = true; };
  }, [streaming, cvReady]);

  // --- Capture & send to Flask ---
  const captureFromCamera = () => {
    const video = videoRef.current;
    const canvas = captureCanvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      sendToServer([new File([blob], 'capture.jpg', { type: 'image/jpeg' })]);
    }, 'image/jpeg');
  };

  // --- Upload ---
  const handleFileUpload = (e) => setUploadedFiles(Array.from(e.target.files));
  const measureUploaded = () => {
    if (uploadedFiles.length === 0) return;
    sendToServer(uploadedFiles);
  };

  // --- Send to server ---
  const sendToServer = async (files) => {
    setBusy(true);
    setResults([]);
    const apiMode = mode === 'no_ref' ? 'no_reference' : 'reference';
    const refDims = mode === 'reference' ? getRefDimensions() : null;

    if (mode === 'reference' && !refDims) {
      setBusy(false);
      setResults([{ filename: '-', error: 'Enter valid reference dimensions.' }]);
      return;
    }

    const fileResults = [];
    for (const file of files) {
      const form = new FormData();
      form.append('image', file);
      form.append('mode', apiMode);
      if (refDims) {
        form.append('reference_width_cm', refDims.w);
        form.append('reference_height_cm', refDims.h);
      }
      if (description) form.append('object_description', description);

      try {
        const res = await fetch('http://localhost:5000/measure', { method: 'POST', body: form });
        const data = await res.json();
        fileResults.push({ filename: file.name, ...data });
      } catch {
        fileResults.push({ filename: file.name, error: 'Server unreachable' });
      }
    }
    setResults(fileResults);
    setBusy(false);
  };

  const bestResult = results
    .filter((r) => !r.error && r.confidence)
    .sort((a, b) => b.confidence - a.confidence)[0];
  const annotated = bestResult?.annotated_image;

  return (
    <div className="max-w-6xl mx-auto p-8 grid grid-cols-1 lg:grid-cols-3 gap-6">

      {/* LEFT */}
      <div className="lg:col-span-2 space-y-4">

        {/* Mode */}
        <div className="flex gap-2 flex-wrap">
          <div className="card p-1 inline-flex gap-1">
            <button onClick={() => setMode('reference')}
              className={`px-4 py-2 rounded-lg text-sm ${mode === 'reference' ? 'bg-brand-600 text-white' : 'text-slate-600 dark:text-slate-300'}`}>
              ✓ Reference Mode
            </button>
            <button onClick={() => setMode('no_ref')}
              className={`px-4 py-2 rounded-lg text-sm flex items-center gap-1 ${mode === 'no_ref' ? 'bg-amber-500 text-white' : 'text-slate-600 dark:text-slate-300'}`}>
              🧪 No Reference
              <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-medium">BETA</span>
            </button>
          </div>

          <div className="card p-1 inline-flex gap-1">
            <button onClick={() => setInputMethod('camera')}
              className={`px-4 py-2 rounded-lg text-sm ${inputMethod === 'camera' ? 'bg-slate-800 dark:bg-slate-700 text-white' : 'text-slate-600 dark:text-slate-300'}`}>
              📷 Live Camera
            </button>
            <button onClick={() => setInputMethod('upload')}
              className={`px-4 py-2 rounded-lg text-sm ${inputMethod === 'upload' ? 'bg-slate-800 dark:bg-slate-700 text-white' : 'text-slate-600 dark:text-slate-300'}`}>
              📁 Upload
            </button>
          </div>
        </div>

        {mode === 'no_ref' && (
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4 text-sm text-amber-800 dark:text-amber-300">
            ⚠️ <strong>Experimental:</strong> no-reference mode is under development.
          </div>
        )}

        {/* Camera */}
        {inputMethod === 'camera' && (
          <div className="card overflow-hidden">
            <div className="aspect-video bg-black relative">
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
              <canvas ref={overlayRef} className="absolute inset-0 w-full h-full pointer-events-none" />
              {!cvReady && streaming && (
                <div className="absolute top-3 left-3 text-xs text-white/80 bg-black/40 px-2 py-1 rounded">
                  Loading detector...
                </div>
              )}
              {streaming && (
                <div className="absolute bottom-3 left-3 bg-black/60 text-white text-xs rounded-lg px-3 py-2 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="inline-block w-3 h-3 border-2 border-green-500"></span> Reference
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-block w-3 h-3 border-2 border-white"></span> Target
                  </div>
                </div>
              )}
            </div>
            <canvas ref={captureCanvasRef} className="hidden" />
            <div className="p-4 flex justify-between">
              <button onClick={startCamera} className="btn-secondary">Start Camera</button>
              <button onClick={captureFromCamera} disabled={!streaming || busy}
                className="btn-primary disabled:bg-slate-300 dark:disabled:bg-slate-700">
                {busy ? 'Measuring...' : 'Capture & Measure'}
              </button>
            </div>
          </div>
        )}

        {/* Upload */}
        {inputMethod === 'upload' && (
          <div className="card p-6">
            <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handleFileUpload} className="hidden" />
            <div onClick={() => fileInputRef.current.click()}
              className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-10 text-center cursor-pointer hover:border-brand-500">
              <p className="text-slate-600 dark:text-slate-300">Click to choose image(s)</p>
              <p className="text-xs text-slate-400 mt-1">Single or multiple photos supported</p>
            </div>
            {uploadedFiles.length > 0 && (
              <>
                <div className="grid grid-cols-4 gap-3 mt-4">
                  {uploadedFiles.map((f, i) => (
                    <div key={i} className="text-xs text-slate-500 truncate border border-slate-200 dark:border-slate-700 rounded-lg p-2 bg-slate-50 dark:bg-slate-800">
                      {f.name}
                    </div>
                  ))}
                </div>
                <button onClick={measureUploaded} disabled={busy} className="btn-primary mt-4 w-full disabled:bg-slate-300 dark:disabled:bg-slate-700">
                  {busy ? 'Measuring...' : `Measure ${uploadedFiles.length} photo${uploadedFiles.length > 1 ? 's' : ''}`}
                </button>
              </>
            )}
          </div>
        )}

        {/* Reference picker */}
        {mode === 'reference' && (
          <div className="card p-5 space-y-4">
            <h3 className="font-semibold">Reference Object</h3>
            <select value={refChoice} onChange={(e) => setRefChoice(e.target.value)}
              className="w-full border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800">
              {COMMON_REFERENCES.map((r) => (
                <option key={r.name} value={r.name}>
                  {r.name}{r.w ? ` — ${r.w} × ${r.h} cm` : ''}
                </option>
              ))}
            </select>

            {isCustom && (
              <div className="grid grid-cols-2 gap-3">
                <input type="number" step="0.01" placeholder="Width cm" value={customW} onChange={(e) => setCustomW(e.target.value)}
                  className="border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800" />
                <input type="number" step="0.01" placeholder="Height cm" value={customH} onChange={(e) => setCustomH(e.target.value)}
                  className="border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800" />
              </div>
            )}
          </div>
        )}

        {/* Description */}
        <div className="card p-5">
          <label className="text-sm text-slate-600 dark:text-slate-400 block mb-2">Object description (optional)</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. hardcover book, laptop, apple" rows={2}
            className="w-full border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 resize-none" />
        </div>
      </div>

      {/* RIGHT: results */}
      <div className="card p-5 h-fit">
        <h3 className="font-semibold mb-3">Results</h3>
        {busy && <p className="text-sm text-slate-500">Processing...</p>}
        {!busy && results.length === 0 && <p className="text-sm text-slate-500">No measurement yet.</p>}
        {annotated && <img src={annotated} alt="Annotated" className="rounded-lg mb-4 border border-slate-100 dark:border-slate-800" />}
        {bestResult && !bestResult.error && (
          <div className="space-y-2 text-sm mb-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex justify-between"><span className="text-slate-500">Width</span><span>{bestResult.width_cm} cm</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Height</span><span>{bestResult.height_cm} cm</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Confidence</span><span>{bestResult.confidence ? (bestResult.confidence * 100).toFixed(0) + '%' : '-'}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Mode</span><span>{bestResult.mode}</span></div>
          </div>
        )}
        {results.find((r) => r.error) && (
          <p className="text-sm text-red-600 dark:text-red-400 mb-3">{results.find((r) => r.error).error}</p>
        )}
        {results.length > 1 && (
          <div className="space-y-2">
            <p className="text-xs text-slate-500 font-medium">ALL CAPTURES</p>
            {results.map((r, i) => (
              <div key={i} className="text-xs flex justify-between border-b border-slate-50 dark:border-slate-800 pb-1">
                <span className="text-slate-500 truncate max-w-[140px]">{r.filename}</span>
                <span>{r.error ? '❌' : `${r.width_cm}×${r.height_cm}`}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}