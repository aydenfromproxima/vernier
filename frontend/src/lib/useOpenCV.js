import { useEffect, useState } from 'react';

export default function useOpenCV() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (window.cv && window.cv.Mat) { setReady(true); return; }

    const check = setInterval(() => {
      if (window.cv && window.cv.Mat) {
        clearInterval(check);
        setReady(true);
      }
    }, 100);

    return () => clearInterval(check);
  }, []);

  return ready;
}