import { QRCodeSVG } from 'qrcode.react';

export default function QrPayload({ value, size = 240 }) {
  return <QRCodeSVG value={value} size={size} role="img" title="Attendance QR credential"
    level="M" marginSize={4} fgColor="#000000" bgColor="#FFFFFF"
    className="mx-auto block h-auto w-full" style={{ maxWidth: size }} />;
}
