import { qrMatrix } from '@/lib/qr';

/** Light modules around the code that scanners need (the standard asks for four). */
const QUIET_ZONE = 4;

/**
 * A QR code as one SVG path, drawn on the server. Dark modules on white, whatever the page theme,
 * because scanners read dark on light.
 */
export function QrCode({ value, label }: { value: string; label: string }) {
  const matrix = qrMatrix(value);
  const dimension = matrix.length + QUIET_ZONE * 2;

  // One rectangle per run of dark modules in a row keeps the path short.
  const path: string[] = [];
  matrix.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (!row[x]) continue;
      let end = x;
      while (end < row.length && row[end]) end++;
      path.push(`M${x + QUIET_ZONE} ${y + QUIET_ZONE}h${end - x}v1h-${end - x}z`);
      x = end;
    }
  });

  return (
    <svg
      viewBox={`0 0 ${dimension} ${dimension}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
    >
      <rect width={dimension} height={dimension} fill="#ffffff" />
      <path d={path.join('')} fill="#0e0e10" />
    </svg>
  );
}
