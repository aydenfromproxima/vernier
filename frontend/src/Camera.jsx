import { useRef, useState } from 'react';

const COMMON_REFERENCES = [
  { name: 'Credit Card (default)', w: 8.56,  h: 5.398 },
  { name: 'A4 Paper',              w: 29.7,  h: 21.0  },
  { name: 'US Dollar Bill',        w: 15.6,  h: 6.63  },
  { name: '₹100 Note',             w: 14.2,  h: 6.6   },
  { name: '₹200 Note',             w: 14.6,  h: 6.6   },
  { name: '₹500 Note',             w: 15.0,  h: 6.6   },
  { name: '₹50 Note',              w: 13.5,  h: 6.6   },
  { name: '₹20 Note',              w: 12.9,  h: 6.3   },
  { name: '15 cm Ruler',           w: 15.0,  h: 2.5   },
  { name: 'CD / DVD',              w: 12.0,  h: 12.0  },
  { name: 'Custom (enter below)',  w: 0,     h: 0     },
];

export default function Camera() {
  const videoRef = useRef(null);
  const fileInputRef = useRef(null);

  const [mode, setMode] = useState('reference');       // 'reference' | 'no_ref'
  const [inputMethod, setInputMethod] = useState('camera');  // 'camera' | 'upload'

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

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      videoRef.current.srcObject = stream;
      setStreaming(true);
    } catch (e) { alert('Camera error: ' + e.message); }
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      sendToServer([new File([blob], 'capture.jpg', { type: 'image/jpeg' })]);
    }, 'image/jpeg');
  };

  const handleFileUpload = (e) => setUploadedFiles(Array.from(e.target.files));

  const measureUploaded = () => {
    if (uploadedFiles.length === 0) return;
    sendToServer(uploadedFiles);
  };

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
    <div className="max-w-6xl mx-auto p-8 grid grid-cols-3 gap-6">

      {/* LEFT */}
      <div className="col-span-2 space-y-4">

        {/* Mode selector */}
        <div className="bg-white border border-gray-200 rounded-xl p-1 inline-flex gap-1">
          <button
            onClick={() => setMode('reference')}
            className={`px-4 py-2 rounded-lg text-sm ${mode === 'reference' ? 'bg-blue-600 text-white' : 'text-gray-600'}`}
          >
            ✓ Reference Mode
          </button>
          <button
            onClick={() => setMode('no_ref')}
            className={`px-4 py-2 rounded-lg text-sm flex items-center gap-1 ${mode === 'no_ref' ? 'bg-amber-500 text-white' : 'text-gray-600'}`}
          >
            🧪 No Reference
            <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-medium">BETA</span>
          </button>
        </div>

        {mode === 'no_ref' && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
            ⚠️ <strong>Experimental:</strong> measures without a reference object using IMU + visual odometry.
            Accuracy is not guaranteed — under development.
          </div>
        )}

        {/* Input method selector */}
        <div className="bg-white border border-gray-200 rounded-xl p-1 inline-flex gap-1">
          <button
            onClick={() => setInputMethod('camera')}
            className={`px-4 py-2 rounded-lg text-sm ${inputMethod === 'camera' ? 'bg-gray-800 text-white' : 'text-gray-600'}`}
          >
            📷 Live Camera
          </button>
          <button
            onClick={() => setInputMethod('upload')}
            className={`px-4 py-2 rounded-lg text-sm ${inputMethod === 'upload' ? 'bg-gray-800 text-white' : 'text-gray-600'}`}
          >
            📁 Upload
          </button>
        </div>

        {/* Camera view */}
        {inputMethod === 'camera' && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="aspect-video bg-black relative">
              <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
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
            <div className="p-4 flex justify-between">
              <button onClick={startCamera} className="bg-gray-100 px-4 py-2 rounded-lg">Start Camera</button>
              <button
                onClick={captureFromCamera}
                disabled={!streaming || busy}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg disabled:bg-gray-300"
              >
                {busy ? 'Measuring...' : 'Capture & Measure'}
              </button>
            </div>
          </div>
        )}

        {/* Upload view */}
        {inputMethod === 'upload' && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handleFileUpload} className="hidden" />
            <div
              onClick={() => fileInputRef.current.click()}
              className="border-2 border-dashed border-gray-300 rounded-xl p-10 text-center cursor-pointer hover:border-blue-500"
            >
              <p className="text-gray-600">Click to choose image(s)</p>
              <p className="text-xs text-gray-400 mt-1">Single or multiple photos supported</p>
            </div>
            {uploadedFiles.length > 0 && (
              <>
                <div className="grid grid-cols-4 gap-3 mt-4">
                  {uploadedFiles.map((f, i) => (
                    <div key={i} className="text-xs text-gray-500 truncate border border-gray-200 rounded-lg p-2 bg-gray-50">
                      {f.name}
                    </div>
                  ))}
                </div>
                <button onClick={measureUploaded} disabled={busy} className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg w-full disabled:bg-gray-300">
                  {busy ? 'Measuring...' : `Measure ${uploadedFiles.length} photo${uploadedFiles.length > 1 ? 's' : ''}`}
                </button>
              </>
            )}
          </div>
        )}

        {/* Reference selection — only in reference mode */}
        {mode === 'reference' && (
          <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
            <h3 className="font-semibold text-gray-800">Reference Object</h3>

            <div>
              <label className="text-sm text-gray-600 block mb-1">Choose a known-size object</label>
              <select
                value={refChoice}
                onChange={(e) => setRefChoice(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white"
              >
                {COMMON_REFERENCES.map((r) => (
                  <option key={r.name} value={r.name}>
                    {r.name}{r.w ? ` — ${r.w} × ${r.h} cm` : ''}
                  </option>
                ))}
              </select>
            </div>

            {isCustom && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm text-gray-600 block mb-1">Width (cm)</label>
                  <input
                    type="number" step="0.01" value={customW}
                    onChange={(e) => setCustomW(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-600 block mb-1">Height (cm)</label>
                  <input
                    type="number" step="0.01" value={customH}
                    onChange={(e) => setCustomH(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            )}

            {!isCustom && selectedRef && (
              <p className="text-xs text-gray-400">
                Place the <strong>{selectedRef.name}</strong> flat next to the target. Algorithm uses{' '}
                {selectedRef.w} × {selectedRef.h} cm as ground truth.
              </p>
            )}
          </div>
        )}

        {/* Description */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <label className="text-sm text-gray-600 block mb-2">Object description (optional)</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. hardcover book, laptop, apple"
            rows={2}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 resize-none"
          />
        </div>
      </div>

      {/* RIGHT: results */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 h-fit">
        <h3 className="font-semibold mb-3">Results</h3>

        {busy && <p className="text-sm text-gray-500">Processing...</p>}
        {!busy && results.length === 0 && <p className="text-sm text-gray-500">No measurement yet.</p>}

        {annotated && <img src={annotated} alt="Annotated" className="rounded-lg mb-4 border border-gray-100" />}

        {bestResult && !bestResult.error && (
          <div className="space-y-2 text-sm mb-4 pb-4 border-b border-gray-100">
            <div className="flex justify-between"><span className="text-gray-500">Width</span><span>{bestResult.width_cm} cm</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Height</span><span>{bestResult.height_cm} cm</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Confidence</span><span>{bestResult.confidence ? (bestResult.confidence * 100).toFixed(0) + '%' : '-'}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Mode</span><span>{bestResult.mode}</span></div>
          </div>
        )}

        {results.find((r) => r.error) && (
          <p className="text-sm text-red-600 mb-3">{results.find((r) => r.error).error}</p>
        )}

        {results.length > 1 && (
          <div className="space-y-2">
            <p className="text-xs text-gray-500 font-medium">ALL CAPTURES</p>
            {results.map((r, i) => (
              <div key={i} className="text-xs flex justify-between border-b border-gray-50 pb-1">
                <span className="text-gray-500 truncate max-w-[140px]">{r.filename}</span>
                <span>{r.error ? '❌' : `${r.width_cm}×${r.height_cm}`}</span>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-gray-100 text-xs text-gray-400 space-y-1">
          <p className="flex items-center gap-2"><span className="inline-block w-3 h-3 border-2 border-green-500"></span> Reference</p>
          <p className="flex items-center gap-2"><span className="inline-block w-3 h-3 border-2 border-gray-500"></span> Target</p>
        </div>
      </div>
    </div>
  );
}