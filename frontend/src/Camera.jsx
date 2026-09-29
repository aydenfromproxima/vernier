import { useRef, useState } from 'react';

export default function Camera() {
  const videoRef = useRef(null);
  const fileInputRef = useRef(null);

  const [tab, setTab] = useState('camera');          // 'camera' | 'upload'
  const [streaming, setStreaming] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([]);   // File[]
  const [refWidth, setRefWidth] = useState('');      // optional reference width
  const [description, setDescription] = useState(''); // optional description
  const [results, setResults] = useState([]);         // array of results
  const [busy, setBusy] = useState(false);

  // -------- CAMERA --------
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      videoRef.current.srcObject = stream;
      setStreaming(true);
    } catch (e) {
      alert('Camera error: ' + e.message);
    }
  };

  const captureFromCamera = async () => {
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    canvas.toBlob((blob) => sendToServer([new File([blob], 'capture.jpg', { type: 'image/jpeg' })]), 'image/jpeg');
  };

  // -------- UPLOAD --------
  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files);
    setUploadedFiles(files);
  };

  const measureUploaded = () => {
    if (uploadedFiles.length === 0) return;
    sendToServer(uploadedFiles);
  };

  // -------- SHARED --------
  const sendToServer = async (files) => {
    setBusy(true);
    setResults([]);

    const fileResults = [];
    for (const file of files) {
      const form = new FormData();
      form.append('image', file);
      form.append('mode', 'reference');
      if (refWidth)    form.append('reference_width_cm', refWidth);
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

  return (
    <div className="max-w-6xl mx-auto p-8 grid grid-cols-3 gap-6">

      {/* LEFT: input area */}
      <div className="col-span-2 space-y-4">

        {/* Tab switch */}
        <div className="bg-white border border-gray-200 rounded-xl p-1 inline-flex">
          <button
            onClick={() => setTab('camera')}
            className={`px-4 py-2 rounded-lg text-sm ${tab === 'camera' ? 'bg-blue-600 text-white' : 'text-gray-600'}`}
          >
            📷 Live Camera
          </button>
          <button
            onClick={() => setTab('upload')}
            className={`px-4 py-2 rounded-lg text-sm ${tab === 'upload' ? 'bg-blue-600 text-white' : 'text-gray-600'}`}
          >
            📁 Upload Photo
          </button>
        </div>

        {/* Camera tab */}
        {tab === 'camera' && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="aspect-video bg-black">
              <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
            </div>
            <div className="p-4 flex justify-between">
              <button onClick={startCamera} className="bg-gray-100 px-4 py-2 rounded-lg">
                Start Camera
              </button>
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

        {/* Upload tab */}
        {tab === 'upload' && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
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
                <button
                  onClick={measureUploaded}
                  disabled={busy}
                  className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg w-full disabled:bg-gray-300"
                >
                  {busy ? 'Measuring...' : `Measure ${uploadedFiles.length} photo${uploadedFiles.length > 1 ? 's' : ''}`}
                </button>
              </>
            )}
          </div>
        )}

        {/* Optional inputs */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <h3 className="font-semibold text-gray-800">Optional Info</h3>

          <div>
            <label className="text-sm text-gray-600 block mb-1">
              Reference object width (cm)
            </label>
            <input
              type="number"
              step="0.01"
              value={refWidth}
              onChange={(e) => setRefWidth(e.target.value)}
              placeholder="Leave empty for credit card (8.56 cm)"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="text-sm text-gray-600 block mb-1">
              Object description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. hardcover book, laptop, apple — helps future classification"
              rows={2}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 resize-none"
            />
          </div>
        </div>
      </div>

      {/* RIGHT: results panel */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 h-fit">
        <h3 className="font-semibold mb-3">Results</h3>

        {results.length === 0 && !busy && (
          <p className="text-sm text-gray-500">No measurement yet.</p>
        )}

        {busy && <p className="text-sm text-gray-500">Processing...</p>}

        {results.length > 0 && bestResult && (
          <div className="space-y-3 text-sm mb-4 pb-4 border-b border-gray-100">
            <p className="text-xs text-blue-600 font-medium">BEST RESULT</p>
            <div className="flex justify-between"><span className="text-gray-500">Width</span><span>{bestResult.width_cm} cm</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Height</span><span>{bestResult.height_cm} cm</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Confidence</span><span>{(bestResult.confidence * 100).toFixed(0)}%</span></div>
          </div>
        )}

        {results.length > 1 && (
          <div className="space-y-2">
            <p className="text-xs text-gray-500 font-medium">ALL CAPTURES</p>
            {results.map((r, i) => (
              <div key={i} className="text-xs flex justify-between border-b border-gray-50 pb-1">
                <span className="text-gray-500 truncate max-w-[140px]">{r.filename}</span>
                <span>
                  {r.error ? '❌' : `${r.width_cm}×${r.height_cm}`}
                </span>
              </div>
            ))}
          </div>
        )}

        {description && (
          <p className="text-xs text-gray-400 mt-4">📝 {description}</p>
        )}
      </div>
    </div>
  );
}