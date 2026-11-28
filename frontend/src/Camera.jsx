import { useRef, useState, useEffect } from 'react';
import useOpenCV from './lib/useOpenCV';
import { detectQuads } from './lib/detectRect';

import { API_URL } from './config';

const REFERENCE_GROUPS = [
  {
    label: 'Cards & Paper',
    items: [
      { name: 'Credit Card (default)', w: 8.56, h: 5.398 },
      { name: 'A4 Paper',              w: 29.7, h: 21.0 },
      { name: 'US Letter',             w: 27.94, h: 21.59 },
      { name: 'US Dollar Bill',        w: 15.6,  h: 6.63 },
    ],
  },
  {
    label: 'Indian Currency — Old Series',
    items: [
      { name: '₹10 Note (old)',   w: 13.7, h: 6.3 },
      { name: '₹20 Note (old)',   w: 14.7, h: 6.3 },
      { name: '₹50 Note (old)',   w: 14.7, h: 7.3 },
      { name: '₹100 Note (old)',  w: 15.7, h: 7.3 },
      { name: '₹500 Note (old)',  w: 15.7, h: 7.3 },
      { name: '₹2000 Note (old)', w: 16.6, h: 6.6 },
    ],
  },
  {
    label: 'Indian Currency — New Series',
    items: [
      { name: '₹10 Note (new)',   w: 12.3, h: 6.3 },
      { name: '₹20 Note (new)',   w: 12.9, h: 6.3 },
      { name: '₹50 Note (new)',   w: 13.5, h: 6.6 },
      { name: '₹100 Note (new)',  w: 14.2, h: 6.6 },
      { name: '₹200 Note (new)',  w: 14.6, h: 6.6 },
      { name: '₹500 Note (new)',  w: 15.0, h: 6.6 },
      { name: '₹2000 Note (new)', w: 16.6, h: 6.6 },
    ],
  },
  {
    label: 'Rulers & Disks',
    items: [
      { name: '15 cm Ruler',  w: 15.0, h: 2.5 },
      { name: '30 cm Ruler',  w: 30.0, h: 3.0 },
      { name: 'CD / DVD',     w: 12.0, h: 12.0 },
    ],
  },
  {
    label: 'Custom',
    items: [
      { name: 'Custom (enter below)', w: 0, h: 0 },
    ],
  },
];

// Flat list for lookup
const ALL_REFS = REFERENCE_GROUPS.flatMap((g) => g.items);

export default function Camera() {
  const cvReady = useOpenCV();
  const videoRef = useRef(null);
  const overlayRef = useRef(null);
  const captureCanvasRef = useRef(null);
  const fileInputRef = useRef(null);

  const [mode, setMode] = useState('reference');
  const [aiResults, setAiResults] = useState(null);
  const [inputMethod, setInputMethod] = useState('camera');
  const [streaming, setStreaming] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([]);

  const [refChoice, setRefChoice] = useState('Credit Card (default)');
  const [customW, setCustomW] = useState('');
  const [customH, setCustomH] = useState('');
  const [description, setDescription] = useState('');

  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [actualW, setActualW] = useState('');
  const [actualH, setActualH] = useState('');
  const [savedAccuracy, setSavedAccuracy] = useState(null);
  const [feedbackBusy, setFeedbackBusy] = useState(false);

  const [swapped, setSwapped] = useState(false);
  const [lastFiles, setLastFiles] = useState([]);

  const selectedRef = ALL_REFS.find((r) => r.name === refChoice);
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
  const fileToBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const classifyObject = async (base64Image) => {
    setAiResults(null);
    try {
      const response = await fetch(`${API_URL}/classify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64Image }),
      });

      const data = await response.json();
      if (data.status === 'success') {
        setAiResults(data.detections);
      } else {
        console.error('Backend error:', data.error);
      }
    } catch (error) {
      console.error('Classification network error:', error);
    }
  };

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
    } catch (e) {
      alert('Camera error: ' + e.message);
    }
  };

  const stopCamera = () => {
    const video = videoRef.current;
    if (video && video.srcObject) {
      video.srcObject.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
    }
    setStreaming(false);

    if (overlayRef.current) {
      const ctx = overlayRef.current.getContext('2d');
      ctx.clearRect(0, 0, overlayRef.current.width, overlayRef.current.height);
    }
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
        setTimeout(loop, 200);
        return;
      }

      const W = 320, H = Math.round((video.videoHeight / video.videoWidth) * 320);
      tmp.width = W;
      tmp.height = H;
      tmpCtx.drawImage(video, 0, 0, W, H);

      const src = window.cv.imread(tmp);
      const quads = detectQuads(window.cv, src);
      src.delete();

      const ctx = overlay.getContext('2d');
      ctx.clearRect(0, 0, overlay.width, overlay.height);

      if (quads.length > 0) {
        quads.sort((a, b) => b.area - a.area);
        const scaleX = overlay.width / W;
        const scaleY = overlay.height / H;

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
        if (ref) drawQuad(ref, '#22c55e', 'Reference');
      }

      setTimeout(loop, 150);
    };

    loop();
    return () => {
      stop = true;
    };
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
  const sendToServer = async (files, isSwap = false) => {
    setBusy(true);
    setResults([]);
    setAiResults(null);
    setSwapped(isSwap);
    setLastFiles(files);
    setActualW('');
    setActualH('');
    setSavedAccuracy(null);

    const apiMode = mode === 'no_ref' ? 'no_reference' : 'reference';
    const refDims = mode === 'reference' ? getRefDimensions() : null;

    if (mode === 'reference' && !refDims) {
      setBusy(false);
      setResults([{ filename: '-', error: 'Enter valid reference dimensions.' }]);
      return;
    }

    // Kick off YOLO classification in parallel on the first image
    if (files.length > 0) {
      fileToBase64(files[0])
        .then((b64) => classifyObject(b64))
        .catch((err) => console.error('Base64 conversion error:', err));
    }

    const fileResults = [];
    for (const file of files) {
      const form = new FormData();
      form.append('image', file);
      form.append('mode', apiMode);
      form.append('swap_ref', isSwap ? 'true' : 'false');
      if (refDims) {
        form.append('reference_width_cm', refDims.w);
        form.append('reference_height_cm', refDims.h);
      }
      if (description) form.append('object_description', description);

      try {
        const res = await fetch(`${API_URL}/measure`, { method: 'POST', body: form });
        const data = await res.json();
        fileResults.push({ filename: file.name, ...data });
      } catch {
        fileResults.push({ filename: file.name, error: 'Server unreachable' });
      }
    }

    setResults(fileResults);
    setBusy(false);
  };

  const submitFeedback = async () => {
    if (!bestResult?.measurement_id) return;
    const w = parseFloat(actualW);
    const h = parseFloat(actualH);
    if (!w || !h) return;

    setFeedbackBusy(true);
    try {
      const res = await fetch(`${API_URL}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          measurement_id: bestResult.measurement_id,
          actual_width_cm: w,
          actual_height_cm: h,
        }),
      });
      const data = await res.json();
      if (data.status === 'saved') {
        setSavedAccuracy(data.accuracy_pct);
      }
    } catch (err) {
      console.error('Feedback error:', err);
    }
    setFeedbackBusy(false);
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
              {!streaming ? (
                <button onClick={startCamera} className="btn-primary">
                  ▶ Start Camera
                </button>
              ) : (
                <button onClick={stopCamera} className="btn-secondary">
                  ⏹ Stop Camera
                </button>
              )}
              <button
                onClick={captureFromCamera}
                disabled={!streaming || busy}
                className="btn-primary disabled:bg-slate-300 dark:disabled:bg-slate-700"
              >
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

            <select
              value={refChoice}
              onChange={(e) => setRefChoice(e.target.value)}
              className="w-full border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800"
            >
              {REFERENCE_GROUPS.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.items.map((r) => (
                    <option key={r.name} value={r.name}>
                      {r.name}{r.w ? ` — ${r.w} × ${r.h} cm` : ''}
                    </option>
                  ))}
                </optgroup>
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

        {aiResults && aiResults.length > 0 && (
          <div className="mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
            <p className="text-xs text-slate-500 font-medium mb-2">DETECTED OBJECT</p>
            <div className="flex flex-wrap gap-2">
              {aiResults
                .filter((d) => d.confidence >= 0.4)
                .slice(0, 2)
                .map((d, idx) => (
                  <span
                    key={idx}
                    className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${
                      idx === 0
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {d.class_name}
                  </span>
                ))}
            </div>
          </div>
        )}

        {bestResult && !bestResult.error && (
          <div className="space-y-2 text-sm mb-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex justify-between"><span className="text-slate-500">Width</span><span>{bestResult.width_cm} cm</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Height</span><span>{bestResult.height_cm} cm</span></div>
            {bestResult.depth_cm !== null && bestResult.depth_cm !== undefined && (
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Depth (3D)</span>
                <span className="font-semibold">{bestResult.depth_cm} cm</span>
              </div>
            )}
            <div className="flex justify-between"><span className="text-slate-500">Mode</span><span>{bestResult.mode}</span></div>

            {mode === 'reference' && (
              <button
                onClick={() => sendToServer(lastFiles, !swapped)}
                disabled={busy || lastFiles.length === 0}
                className="w-full mt-2 py-1.5 rounded-lg text-xs font-medium border border-indigo-500/40 text-indigo-400 hover:bg-indigo-500/10 disabled:opacity-40"
              >
                {busy ? 'Swapping...' : swapped ? 'Undo Swap (Restore Original)' : 'Swap Ref & Target'}
              </button>
            )}
          </div>
        )}

        {bestResult && !bestResult.error && bestResult.measurement_id && (
          <div className="mb-4 pb-4 border-b border-slate-100 dark:border-slate-800 space-y-2">
            <p className="text-xs text-slate-500 font-medium">LOG ACTUAL SIZE (RULER)</p>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="0.1"
                placeholder="Actual W (cm)"
                value={actualW}
                onChange={(e) => setActualW(e.target.value)}
                className="border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800"
              />
              <input
                type="number"
                step="0.1"
                placeholder="Actual H (cm)"
                value={actualH}
                onChange={(e) => setActualH(e.target.value)}
                className="border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800"
              />
            </div>
            <button
              onClick={submitFeedback}
              disabled={feedbackBusy || !actualW || !actualH}
              className="w-full py-1.5 rounded-lg text-xs font-medium bg-slate-800 dark:bg-slate-700 text-white disabled:opacity-40"
            >
              {feedbackBusy ? 'Saving...' : 'Save & Calculate Accuracy'}
            </button>
            {savedAccuracy !== null && (
              <p className={`text-xs font-semibold text-center ${savedAccuracy >= 90 ? 'text-green-600 dark:text-green-400' : 'text-amber-600 dark:text-amber-400'}`}>
                Logged Accuracy: {savedAccuracy}%
              </p>
            )}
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