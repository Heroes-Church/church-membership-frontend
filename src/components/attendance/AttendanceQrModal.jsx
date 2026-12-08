import { useMemo, useRef, useState } from 'react';
import { Copy, Download, ExternalLink, QrCode, X } from 'lucide-react';
import QRCode from '../dashboard/qr/index.js';

export default function AttendanceQrModal({
  title,
  subtitle,
  description,
  footnote,
  path,
  onClose,
}) {
  const svgRef = useRef(null);
  const [notice, setNotice] = useState('');
  const link = useMemo(() => new URL(path, window.location.origin).toString(), [path]);
  const qr = useMemo(() => {
    const code = new QRCode(-1, 1);
    code.addData(link);
    code.make();
    return code;
  }, [link]);
  const side = qr.getModuleCount();
  const darkModules = qr.modules
    .flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : '')))
    .join('');

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setNotice('Link copied to clipboard.');
    } catch {
      setNotice('Could not copy the link. You can select and copy it above.');
    }
  }

  function downloadQr() {
    if (!svgRef.current) return;
    const svg = new XMLSerializer().serializeToString(svgRef.current);
    const objectUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = 'attendance-check-in-qr.svg';
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 p-4" role="dialog" aria-modal="true" aria-labelledby="attendance-qr-title">
      <section className="w-full max-w-[500px] rounded-xl bg-[#fffdfd] p-6 shadow-2xl sm:p-7">
        <header className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="attendance-primary-surface grid size-8 shrink-0 place-items-center rounded-lg"><QrCode size={18} /></span>
            <div className="min-w-0">
              <h2 id="attendance-qr-title" className="text-xl font-semibold text-gray-900">{title}</h2>
              {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close QR code" className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100"><X size={19} /></button>
        </header>
        {description && <p className="mt-4 text-sm leading-5 text-gray-500">{description}</p>}
        <div className="mx-auto my-5 max-w-[270px] rounded-xl bg-white p-3 shadow-md">
          <svg ref={svgRef} role="img" aria-label="Scan to open the attendance check-in page" viewBox={[-4, -4, side + 8, side + 8].join(' ')} className="block h-auto w-full" shapeRendering="crispEdges">
            <rect x="-4" y="-4" width={side + 8} height={side + 8} fill="white" />
            <path d={darkModules} fill="#111827" />
          </svg>
        </div>
        <div className="flex items-stretch gap-2">
          <input aria-label="Check-in link" value={link} readOnly onFocus={(event) => event.target.select()} className="attendance-primary-outline min-w-0 flex-1 rounded-lg border-2 bg-white px-3 py-2.5 text-sm outline-none" />
          <button type="button" onClick={() => void copyLink()} aria-label="Copy check-in link" title="Copy check-in link" className="grid size-11 shrink-0 place-items-center rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50"><Copy size={17} /></button>
          <a href={link} target="_blank" rel="noopener noreferrer" aria-label="Open check-in link in a new tab" title="Open check-in page" className="grid size-11 shrink-0 place-items-center rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50"><ExternalLink size={17} /></a>
        </div>
        {notice && <p className="mt-2 text-sm text-emerald-700" role="status">{notice}</p>}
        <button type="button" onClick={downloadQr} className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-gray-200 bg-white text-sm font-semibold text-gray-700 hover:bg-gray-50"><Download size={17} />Download QR Code</button>
        {footnote && <p className="mt-4 text-center text-xs leading-5 text-gray-500">{footnote}</p>}
      </section>
    </div>
  );
}
