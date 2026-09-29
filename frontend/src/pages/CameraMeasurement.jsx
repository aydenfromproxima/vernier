import { useRef, useState } from 'react';
import Layout from '../components/layout/Layout';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { Camera, RefreshCw } from 'lucide-react';

export default function CameraMeasurement() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [streaming, setStreaming] = useState(false);
  const [result, setResult] = useState(null);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      videoRef.current.srcObject = stream;
      setStreaming(true);
    } catch (err) {
      alert('Camera access denied: ' + err.message);
    }
  };

  const capture = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);

    canvas.toBlob(async (blob) => {
      const form = new FormData();
      form.append('image', blob, 'capture.jpg');
      form.append('mode', 'reference');

      try {
        const res = await fetch('/api/measure', { method: 'POST', body: form });
        const data = await res.json();
        setResult(data);
      } catch {
        setResult({ error: 'Server unreachable' });
      }
    }, 'image/jpeg');
  };

  return (
    <Layout title="Camera Measurement">
      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2">
          <Card className="p-0 overflow-hidden">
            <div className="relative bg-black aspect-video">
              <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
              {!streaming && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <Button onClick={startCamera}>
                    <Camera className="w-4 h-4 inline mr-2" /> Start Camera
                  </Button>
                </div>
              )}
            </div>
            <canvas ref={canvasRef} className="hidden" />
            <div className="p-4 flex justify-between items-center border-t border-gray-100">
              <span className="text-xs text-gray-500">
                Place a reference object (credit card) next to the target for best accuracy.
              </span>
              <Button onClick={capture} disabled={!streaming}>
                Capture & Measure
              </Button>
            </div>
          </Card>
        </div>

        <Card>
          <h3 className="font-semibold mb-4">Detection Details</h3>
          {result ? (
            <div className="space-y-3 text-sm">
              {result.error ? (
                <p className="text-red-600">{result.error}</p>
              ) : (
                <>
                  <div className="flex justify-between"><span className="text-gray-500">Width</span><span className="font-medium">{result.width_cm} cm</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Height</span><span className="font-medium">{result.height_cm} cm</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Mode</span><Badge>{result.mode}</Badge></div>
                  <div className="flex justify-between"><span className="text-gray-500">Confidence</span><span className="font-medium">{(result.confidence * 100).toFixed(0)}%</span></div>
                </>
              )}
            </div>
          ) : (
            <p className="text-sm text-gray-500">No measurement yet. Capture an image to see results.</p>
          )}
        </Card>
      </div>
    </Layout>
  );
}