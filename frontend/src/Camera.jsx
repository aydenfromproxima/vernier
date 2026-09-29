import { useRef, useState } from 'react';

export default function Camera() {
  const videoRef = useRef(null);
  const [streaming, setStreaming] = useState(false);
  const [result, setResult] = useState(null);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      videoRef.current.srcObject = stream;
      setStreaming(true);
    } catch (e) { alert('Camera error: ' + e.message); }
  };

  const capture = async () => {
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);

    canvas.toBlob(async (blob) => {
      const form = new FormData();
      form.append('image', blob, 'capture.jpg');
      form.append('mode', 'reference');

      try {
        const res = await fetch('http://localhost:5000/measure', {
          method: 'POST',
          body: form,
        });
        const data = await res.json();
        setResult(data);
      } catch (err) {
        setResult({ error: 'Flask server unreachable. Is it running on port 5000?' });
      }
    }, 'image/jpeg');
  };

  return (
    <div className="max-w-4xl mx-auto p-10 grid grid-cols-3 gap-6">
      <div className="col-span-2 bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="aspect-video bg-black">
          <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
        </div>
        <div className="p-4 flex justify-between">
          <button onClick={startCamera} className="bg-gray-100 px-4 py-2 rounded-lg">Start Camera</button>
          <button onClick={capture} disabled={!streaming} className="bg-blue-600 text-white px-4 py-2 rounded-lg disabled:bg-gray-300">
            Capture & Measure
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h3 className="font-semibold mb-3">Detection</h3>
        {result ? (
          result.error ? (
            <p className="text-sm text-red-600">{result.error}</p>
          ) : (
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Width</span><span>{result.width_cm} cm</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Height</span><span>{result.height_cm} cm</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Confidence</span><span>{(result.confidence * 100).toFixed(0)}%</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Mode</span><span>{result.mode}</span></div>
            </div>
          )
        ) : <p className="text-sm text-gray-500">No measurement yet.</p>}
      </div>
    </div>
  );
}