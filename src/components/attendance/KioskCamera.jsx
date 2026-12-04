import { useEffect, useRef, useState } from 'react';
import { CircleAlert, Video } from 'lucide-react';
import { scanOnce, stopCamera } from '../../services/kioskScanner';

const cameraErrors = {
  NotAllowedError: 'Camera permission was denied. Allow it in your browser or use manual attendance.',
  NotFoundError: 'No camera is available. Use manual attendance.',
  NotReadableError: 'The camera may be in use. Close the other application or use manual attendance.',
  OverconstrainedError: 'This camera is unavailable. Choose another camera.',
};

export default function KioskCamera({ onCode, onStop }) {
  const videoRef = useRef(null);
  const [device, setDevice] = useState('');
  const [devices, setDevices] = useState([]);
  const [status, setStatus] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    let stream;
    let cancelScan;
    const video = videoRef.current;
    const release = () => {
      cancelScan?.();
      stopCamera(stream);
      video.srcObject = null;
    };

    async function start() {
      try {
        if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
          throw new Error('Camera access requires HTTPS or localhost. Use manual attendance.');
        }
        const Detector = window.BarcodeDetector;
        if (!Detector || !(await Detector.getSupportedFormats()).includes('qr_code')) {
          throw new Error('This browser cannot scan QR codes. Use manual attendance.');
        }
        if (!active) return;
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false, video: device ? { deviceId: { exact: device } } : { facingMode: { ideal: 'environment' } },
        });
        if (!active) {
          stopCamera(stream);
          return;
        }
        video.srcObject = stream;
        await video.play();
        if (!active) return;
        setStatus({ device, attempt, message: 'Scanning for a Digital Church ID.' });
        cancelScan = scanOnce(new Detector({ formats: ['qr_code'] }), video, value => {
          release();
          onCode(value);
        }, () => {
          release();
          setStatus({ device, attempt, error: true, message: 'The scanner stopped. Restart the camera or use manual attendance.' });
        });
        const inputs = await navigator.mediaDevices.enumerateDevices().catch(() => []);
        if (active) setDevices(inputs.filter(input => input.kind === 'videoinput'));
      } catch (error) {
        release();
        if (active) setStatus({ device, attempt, error: true,
          message: cameraErrors[error.name] || (error.name === 'Error' ? error.message : 'The camera could not start. Use manual attendance.') });
      }
    }

    void start();
    return () => {
      active = false;
      release();
    };
  }, [attempt, device, onCode]);

  const current = status?.device === device && status.attempt === attempt ? status : null;
  const scanning = current && !current.error;
  return <section className="studio-camera-controls">
    <div className="studio-camera studio-camera-live">
      <video ref={videoRef} muted playsInline aria-label="Camera preview" />
      {scanning && <div className="studio-viewfinder" aria-hidden="true">
        <span /><span /><span /><span />
        <i />
      </div>}
    </div>
    <div className={'studio-feedback studio-' + (current?.error ? 'error' : 'pending')} role={current?.error ? 'alert' : 'status'}>
      {current?.error ? <CircleAlert size={20} aria-hidden="true" /> : <Video size={20} aria-hidden="true" />}
      <p>{current?.message ?? 'Starting camera...'}{scanning && ' Position the QR inside the brackets.'}</p>
    </div>
    <div className="studio-camera-toolbar">
      {devices.length > 1 && <label className="studio-camera-select">Camera
        <select value={device} onChange={event => setDevice(event.target.value)} className="studio-input">
          <option value="">Automatic</option>
          {devices.map((input, index) => <option key={input.deviceId} value={input.deviceId}>{input.label || 'Camera ' + (index + 1)}</option>)}
        </select>
      </label>}
      {current?.error && <button type="button" onClick={() => setAttempt(value => value + 1)} className="studio-button">Restart camera</button>}
      <button type="button" onClick={onStop} className="studio-button">Stop camera</button>
    </div>
  </section>;
}
