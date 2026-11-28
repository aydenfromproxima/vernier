import { useRef, useState, useEffect } from 'react';
import { API_URL } from './config';

const REFERENCE_OPTIONS = [
  { name: 'Credit / Debit Card (default)', w: 8.56, h: 5.398 },
  { name: 'A4 Paper', w: 29.7, h: 21.0 },
  { name: '₹100 Note', w: 14.2, h: 6.6 },
  { name: '₹500 Note', w: 15.0, h: 6.6 },
  { name: '15 cm Ruler', w: 15.0, h: 2.5 },
  { name: 'Custom (enter below)', w: 0, h: 0 },
];

const SAMPLE_PHOTOS = [
  {
    label: 'Sample 1 (Card Ref)',
    url: '/samples/sample-card.jpg',
    filename: 'sample-card.jpg',
    refName: 'Credit / Debit Card (default)',
    refDims: { w: 8.56, h: 5.398 },
  },
  {
    label: 'Sample 2 (₹500 Note)',
    url: '/samples/sample-note.jpg',
    filename: 'sample-note.jpg',
    refName: '₹500 Note',
    refDims: { w: 15.0, h: 6.6 },
  },
];

export default function Camera() {
  const videoRef = useRef(null);
  const captureCanvasRef = useRef(null);
  const fileInputRef = useRef(null);

  const [inputMethod, setInputMethod] = useState('camera');
  const [streaming, setStreaming] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([]);

  const [refChoice, setRefChoice] = useState(REFERENCE_OPTIONS[0].name);
  const [customW, setCustomW] = useState('');
  const [customH, setCustomH] = useState('');

  const [results, setResults] = useState([]);
  const [aiResults, setAiResults] = useState(null);
  const [busy, setBusy] = useState(false);

  const [swapped, setSwapped] = useState(false);
  const [lastFiles, setLastFiles] = useState([]);
  const [unit, setUnit] = useState('cm');
  const [manualDepth, setManualDepth] = useState('');

  const selectedRef = REFERENCE_OPTIONS.find((r) => r.name === refChoice);
  const isCustom = refChoice === 'Custom (enter below)';

  const getRefDimensions = () => {
    if (isCustom) {
      const w = parseFloat(customW);
      const h = parseFloat(customH);
      if (!w || !h) return null;
      return { w, h };
    }
    return { w: selectedRef.w, h: selectedRef.h };
  };

  // --- Unit conversion helpers ---
  const formatDim = (cm) => {
    if (cm === null || cm === undefined) return '—';
    if (unit === 'mm') return `${(cm * 10).toFixed(1)} mm`;
    if (unit === 'in') return `${(cm / 2.54).toFixed(2)} in`;
    return `${cm.toFixed(2)} cm`;
  };

  const formatArea = (wCm, hCm) => {
    const areaCm2 = wCm * hCm;
    if (unit === 'mm') return `${(areaCm2 * 100).toFixed(0)} mm²`;
    if (unit === 'in') return `${(areaCm2 / 6.4516).toFixed(2)} in²`;
    return `${areaCm2.toFixed(1)} cm²`;
  };

  const formatVolume = (wCm, hCm, dCm) => {
    const volCm3 = wCm * hCm * dCm;
    if (unit === 'mm') return `${(volCm3 * 1000).toFixed(0)} mm³`;
    if (unit === 'in') return `${(volCm3 / 16.3871).toFixed(2)} in³`;
    return `${volCm3.toFixed(1)} cm³`;
  };

  // --- Camera controls ---
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: 1280, height: 720 },
      });
      videoRef.current.srcObject = stream;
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
  };

  useEffect(() => {
    if (inputMethod !== 'camera') stopCamera();
    return () => stopCamera();
  }, [inputMethod]);

  const captureFromCamera = () => {
    const video = videoRef.current;
    const canvas = captureCanvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      if (blob) {
        sendToServer([new File([blob], 'capture.jpg', { type: 'image/jpeg' })]);
      }
    }, 'image/jpeg');
  };

  // --- Upload & Sample Photos ---
  const handleFileUpload = (e) => setUploadedFiles(Array.from(e.target.files));
  const measureUploaded = () => {
    if (uploadedFiles.length > 0) sendToServer(uploadedFiles);
  };

  const runSample = async (sample) => {
    try {
      setRefChoice(sample.refName);
      const res = await fetch(sample.url);
      if (!res.ok) throw new Error('Sample image not found');
      const blob = await res.blob();
      const file = new File([blob], sample.filename, { type: blob.type || 'image/jpeg' });
      sendToServer([file], false, sample.refDims);
    } catch {
      setResults([
        {
          filename: sample.filename,
          error: `Sample file missing. Add ${sample.filename} inside frontend/public/samples/.`,
        },
      ]);
    }
  };

  // --- Classification helper ---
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
      const res = await fetch(`${API_URL}/classify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64Image }),
      });
      const data = await res.json();
      if (data.status === 'success') setAiResults(data.detections);
    } catch (err) {
      console.error('Classification error:', err);
    }
  };

  // --- Send to Flask ---
  const sendToServer = async (files, isSwap = false, overrideRefDims = null) => {
    const refDims = overrideRefDims || getRefDimensions();
    if (!refDims) {
      setResults([{ filename: '-', error: 'Enter valid reference dimensions.' }]);
      return;
    }

    setBusy(true);
    setResults([]);
    setManualDepth('');
    setAiResults(null);
    setSwapped(isSwap);
    setLastFiles(files);

    if (files.length > 0) {
      fileToBase64(files[0])
        .then((b64) => classifyObject(b64))
        .catch(() => {});
    }

    const token = localStorage.getItem('vernier-token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    const fileResults = [];
    for (const file of files) {
      const form = new FormData();
      form.append('image', file);
      form.append('mode', 'reference');
      form.append('swap_ref', isSwap ? 'true' : 'false');
      form.append('reference_width_cm', refDims.w);
      form.append('reference_height_cm', refDims.h);

      try {
        const res = await fetch(`${API_URL}/measure`, {
          method: 'POST',
          headers,
          body: form,
        });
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
    <div className="max-w-6xl mx-auto p-4 sm:p-8 grid grid-cols-1 lg:grid-cols-3 gap-6">

      {/* LEFT */}
      <div className="lg:col-span-2 space-y-4">

        {/* Input method toggle + One-click Demo Samples */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="card p-1 inline-flex gap-1">
            <button
              onClick={() => setInputMethod('camera')}
              className={`px-4 py-2 rounded-lg text-sm ${
                inputMethod === 'camera'
                  ? 'bg-brand-600 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Camera
            </button>
            <button
              onClick={() => setInputMethod('upload')}
              className={`px-4 py-2 rounded-lg text-sm ${
                inputMethod === 'upload'
                  ? 'bg-brand-600 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Upload
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-slate-500">Quick Demo:</span>
            {SAMPLE_PHOTOS.map((s) => (
              <button
                key={s.label}
                onClick={() => runSample(s)}
                disabled={busy}
                className="px-3 py-1.5 rounded-lg text-xs font-medium border border-indigo-500/40 text-indigo-500 dark:text-indigo-300 hover:bg-indigo-500/10 disabled:opacity-40"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Camera */}
        {inputMethod === 'camera' && (
          <div className="card overflow-hidden">
            <div className="aspect-video bg-black relative">
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
            </div>
            <canvas ref={captureCanvasRef} className="hidden" />
            <div className="p-4 flex justify-between flex-wrap gap-2">
              {!streaming ? (
                <button onClick={startCamera} className="btn-primary">
                  Start Camera
                </button>
              ) : (
                <button onClick={stopCamera} className="btn-secondary">
                  Stop Camera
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
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileUpload}
              className="hidden"
            />
            <div
              onClick={() => fileInputRef.current.click()}
              className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-10 text-center cursor-pointer hover:border-brand-500"
            >
              <p className="text-slate-600 dark:text-slate-300">Click to choose image(s)</p>
              <p className="text-xs text-slate-400 mt-1">Single or multiple photos supported</p>
            </div>
            {uploadedFiles.length > 0 && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
                  {uploadedFiles.map((f, i) => (
                    <div
                      key={i}
                      className="text-xs text-slate-500 truncate border border-slate-200 dark:border-slate-700 rounded-lg p-2 bg-slate-50 dark:bg-slate-800"
                    >
                      {f.name}
                    </div>
                  ))}
                </div>
                <button
                  onClick={measureUploaded}
                  disabled={busy}
                  className="btn-primary mt-4 w-full disabled:bg-slate-300 dark:disabled:bg-slate-700"
                >
                  {busy ? 'Measuring...' : `Measure ${uploadedFiles.length} photo${uploadedFiles.length > 1 ? 's' : ''}`}
                </button>
              </>
            )}
          </div>
        )}

        {/* Reference picker */}
        <div className="card p-5 space-y-4">
          <h3 className="font-semibold">Reference Object</h3>
          <select
            value={refChoice}
            onChange={(e) => setRefChoice(e.target.value)}
            className="w-full border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800"
          >
            {REFERENCE_OPTIONS.map((r) => (
              <option key={r.name} value={r.name}>
                {r.name}{r.w ? ` — ${r.w} × ${r.h} cm` : ''}
              </option>
            ))}
          </select>

          {isCustom && (
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                step="0.01"
                placeholder="Width cm"
                value={customW}
                onChange={(e) => setCustomW(e.target.value)}
                className="border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800"
              />
              <input
                type="number"
                step="0.01"
                placeholder="Height cm"
                value={customH}
                onChange={(e) => setCustomH(e.target.value)}
                className="border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800"
              />
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: Results */}
      <div className="card p-5 h-fit">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold">Results</h3>
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 text-[11px]">
            {['cm', 'mm', 'in'].map((u) => (
              <button
                key={u}
                onClick={() => setUnit(u)}
                className={`px-2 py-0.5 rounded-md font-medium transition ${
                  unit === u
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        </div>

        {busy && <p className="text-sm text-slate-500">Processing...</p>}
        {!busy && results.length === 0 && <p className="text-sm text-slate-500">No measurement yet.</p>}

        {annotated && (
          <div className="mb-4 space-y-2">
            <img
              src={annotated}
              alt="Annotated"
              className="rounded-lg border border-slate-100 dark:border-slate-800 w-full"
            />
            <a
              href={annotated}
              download={`vernier-scan-${Date.now()}.jpg`}
              className="block w-full text-center py-1.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Download Annotated Scan
            </a>
          </div>
        )}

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
            {/* CV Pipeline Badges */}
            <div className="flex flex-wrap gap-1.5 mb-2">
              {bestResult.perspective_corrected && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-indigo-500/15 text-indigo-500 dark:text-indigo-300 border border-indigo-500/30">
                  Perspective Corrected (Homography)
                </span>
              )}
              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                Confidence: {Math.round(bestResult.confidence * 100)}%
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-500">Width</span>
              <span className="font-medium">{formatDim(bestResult.width_cm)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Height</span>
              <span className="font-medium">{formatDim(bestResult.height_cm)}</span>
            </div>
            {bestResult.depth_cm !== null && bestResult.depth_cm !== undefined && (
              <div className="flex justify-between">
                <span className="text-slate-500">Depth (3D)</span>
                <span className="font-semibold">{formatDim(bestResult.depth_cm)}</span>
              </div>
            )}

            <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800/70 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Surface Area</span>
                <span>{formatArea(bestResult.width_cm, bestResult.height_cm)}</span>
              </div>
              
              <div className="flex items-center justify-between gap-2">
                <label className="text-slate-500">Thickness(optional)</label>
                <input
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="e.g. 1.5"
                    value={manualDepth}
                    onChange={(e) => setManualDepth(e.target.value)}
                    className="w-20 px-2 py-1 text-right rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                  />
                  <span className="text-slate-400">cm</span>
              </div>

              {parseFloat(manualDepth) > 0 && (
                <div className="flex justify-between font-medium text-indigo-500 dark:text-indigo-400">
                  <span>Approx. Volume</span>
                  <span>
                    {formatVolume(
                      bestResult.width_cm,
                      bestResult.height_cm,
                      parseFloat(manualDepth)
                    )}
                  </span>
                </div>
              )}
              {bestResult.depth_cm > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Approx. Volume</span>
                  <span>{formatVolume(bestResult.width_cm, bestResult.height_cm, bestResult.depth_cm)}</span>
                </div>
              )}
            </div>

            <button
              onClick={() => sendToServer(lastFiles, !swapped)}
              disabled={busy || lastFiles.length === 0}
              className="w-full mt-2 py-1.5 rounded-lg text-xs font-medium border border-indigo-500/40 text-indigo-400 hover:bg-indigo-500/10 disabled:opacity-40"
            >
              {busy ? 'Swapping...' : swapped ? 'Undo Swap (Restore Original)' : 'Swap Ref & Target'}
            </button>
          </div>
        )}

        {results.find((r) => r.error) && (
          <p className="text-sm text-red-600 dark:text-red-400 mb-3">
            {results.find((r) => r.error).error}
          </p>
        )}

        {results.length > 1 && (
          <div className="space-y-2">
            <p className="text-xs text-slate-500 font-medium">ALL CAPTURES</p>
            {results.map((r, i) => (
              <div
                key={i}
                className="text-xs flex justify-between border-b border-slate-50 dark:border-slate-800 pb-1"
              >
                <span className="text-slate-500 truncate max-w-[140px]">{r.filename}</span>
                <span>{r.error ? 'Error' : `${formatDim(r.width_cm)} × ${formatDim(r.height_cm)}`}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}