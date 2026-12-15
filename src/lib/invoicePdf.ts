import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

export interface BookingInvoicePdfInput {
  bookingId: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  serviceType: string;
  tripType: string;
  scheduledStartTime: string;
  durationLabel: string;
  pickupAddress: string;
  dropAddress?: string;
  vehicleInfo?: string;
  baseAmount: number;
  taxAmount: number;
  discountAmount?: number;
  totalAmount: number;
  paymentMethod?: string;
}

interface DecodedPng {
  width: number;
  height: number;
  rgbDeflated: Buffer;
  alphaDeflated: Buffer | null;
}

let cachedLogo: DecodedPng | null | undefined;

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function loadLogoPng(): DecodedPng | null {
  if (cachedLogo !== undefined) return cachedLogo;
  try {
    const logoPath = path.join(process.cwd(), 'public', 'logo.png');
    if (!fs.existsSync(logoPath)) {
      cachedLogo = null;
      return null;
    }
    const buf = fs.readFileSync(logoPath);
    if (buf.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') {
      cachedLogo = null;
      return null;
    }

    let offset = 8;
    let width = 0;
    let height = 0;
    let bitDepth = 8;
    let colorType = 6;
    const idatChunks: Buffer[] = [];

    while (offset < buf.length) {
      const length = buf.readUInt32BE(offset);
      const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
      const data = buf.subarray(offset + 8, offset + 8 + length);
      if (type === 'IHDR') {
        width = data.readUInt32BE(0);
        height = data.readUInt32BE(4);
        bitDepth = data[8];
        colorType = data[9];
      } else if (type === 'IDAT') {
        idatChunks.push(data);
      } else if (type === 'IEND') {
        break;
      }
      offset += 12 + length;
    }

    if (!width || !height || bitDepth !== 8 || (colorType !== 6 && colorType !== 2)) {
      cachedLogo = null;
      return null;
    }

    const bpp = colorType === 6 ? 4 : 3;
    const stride = width * bpp;
    const inflated = zlib.inflateSync(Buffer.concat(idatChunks));
    const raw = Buffer.alloc(height * stride);

    let inPos = 0;
    for (let y = 0; y < height; y++) {
      const filter = inflated[inPos++];
      const rowStart = y * stride;
      for (let x = 0; x < stride; x++) {
        const val = inflated[inPos++];
        const left = x >= bpp ? raw[rowStart + x - bpp] : 0;
        const up = y > 0 ? raw[rowStart - stride + x] : 0;
        const upLeft = y > 0 && x >= bpp ? raw[rowStart - stride + x - bpp] : 0;

        let recon = val;
        if (filter === 1) recon = (val + left) & 0xff;
        else if (filter === 2) recon = (val + up) & 0xff;
        else if (filter === 3) recon = (val + ((left + up) >> 1)) & 0xff;
        else if (filter === 4) recon = (val + paethPredictor(left, up, upLeft)) & 0xff;
        raw[rowStart + x] = recon;
      }
    }

    const rgb = Buffer.alloc(width * height * 3);
    const alpha = colorType === 6 ? Buffer.alloc(width * height) : null;

    for (let i = 0, p = 0, rPos = 0; i < width * height; i++) {
      rgb[rPos++] = raw[p++];
      rgb[rPos++] = raw[p++];
      rgb[rPos++] = raw[p++];
      if (alpha) {
        alpha[i] = raw[p++];
      }
    }

    cachedLogo = {
      width,
      height,
      rgbDeflated: zlib.deflateSync(rgb),
      alphaDeflated: alpha ? zlib.deflateSync(alpha) : null,
    };
    return cachedLogo;
  } catch {
    cachedLogo = null;
    return null;
  }
}

function pdfEscape(text: string): string {
  return text
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [''];
}

function approxTextWidth(text: string, size: number, bold = false): number {
  let width = 0;
  const factor = bold ? 1.04 : 1;
  for (const ch of text) {
    if (ch === ' ') width += 0.28;
    else if ('ilI.,:|!'.includes(ch)) width += 0.26;
    else if ('mwMW@'.includes(ch)) width += 0.78;
    else if (ch >= 'A' && ch <= 'Z') width += 0.64;
    else if (ch >= '0' && ch <= '9') width += 0.556;
    else width += 0.5;
  }
  return width * size * factor;
}

export async function generateBookingInvoicePdf(
  data: BookingInvoicePdfInput,
): Promise<Buffer> {
  const logo = loadLogoPng();
  const ops: string[] = [];

  const drawText = (
    text: string,
    x: number,
    y: number,
    options: {
      font?: 'F1' | 'F2';
      size?: number;
      color?: [number, number, number];
      alignRight?: boolean;
    } = {},
  ) => {
    const font = options.font || 'F1';
    const size = options.size || 10;
    const [r, g, b] = options.color || [0.06, 0.09, 0.16];
    const finalX = options.alignRight
      ? x - approxTextWidth(text, size, font === 'F2')
      : x;
    ops.push(
      `BT /${font} ${size} Tf ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg 1 0 0 1 ${finalX.toFixed(2)} ${y} Tm (${pdfEscape(text)}) Tj ET`,
    );
  };

  const drawLine = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: [number, number, number] = [0.87, 0.89, 0.92],
    width = 0.75,
  ) => {
    ops.push(
      `${width} w ${color[0].toFixed(3)} ${color[1].toFixed(3)} ${color[2].toFixed(3)} RG ${x1} ${y1} m ${x2} ${y2} l S`,
    );
  };

  const fillRect = (
    x: number,
    y: number,
    w: number,
    h: number,
    color: [number, number, number],
  ) => {
    ops.push(
      `${color[0].toFixed(3)} ${color[1].toFixed(3)} ${color[2].toFixed(3)} rg ${x} ${y} ${w} ${h} re f`,
    );
  };

  const strokeRect = (
    x: number,
    y: number,
    w: number,
    h: number,
    color: [number, number, number] = [0.886, 0.91, 0.941],
    width = 0.75,
  ) => {
    ops.push(
      `${width} w ${color[0].toFixed(3)} ${color[1].toFixed(3)} ${color[2].toFixed(3)} RG ${x} ${y} ${w} ${h} re S`,
    );
  };

  const emerald: [number, number, number] = [0.008, 0.208, 0.149];
  const goldColor: [number, number, number] = [0.773, 0.659, 0.502];
  const goldText: [number, number, number] = [0.549, 0.427, 0.263];
  const dark: [number, number, number] = [0.059, 0.09, 0.165];
  const muted: [number, number, number] = [0.392, 0.455, 0.545];
  const softBg: [number, number, number] = [0.976, 0.98, 0.988];
  const borderCol: [number, number, number] = [0.886, 0.91, 0.941];

  // 1. Centered Logo Background Watermark (7% opacity)
  if (logo) {
    ops.push('q /GS1 gs 290 0 0 290 152.5 270 cm /Im1 Do Q');
  }

  // 2. Letterhead Top Accent Bars
  fillRect(0, 836, 595, 6, emerald);
  fillRect(0, 833, 595, 2, goldColor);

  // 3. Letterhead Header: Logo + Company Details (Left) & Invoice Meta (Right)
  if (logo) {
    ops.push('q 52 0 0 52 50 758 cm /Im1 Do Q');
  }
  const brandX = logo ? 114 : 50;
  drawText('DRIVONIX', brandX, 792, { font: 'F2', size: 19, color: emerald });
  drawText('DRIVER & VALET SERVICES', brandX, 777, { font: 'F2', size: 8, color: goldText });
  drawText('11-3-357/16/4/A, Parsigutta, Secunderabad, Hyderabad, Telangana', brandX, 764, {
    font: 'F1',
    size: 8.5,
    color: muted,
  });
  drawText('+91 77996 67934  |  drivonix2@gmail.com', brandX, 752, {
    font: 'F1',
    size: 8.5,
    color: muted,
  });

  drawText('BOOKING INVOICE', 545, 792, { font: 'F2', size: 14, color: emerald, alignRight: true });
  drawText(`Invoice #: INV-${data.bookingId}`, 545, 775, { font: 'F1', size: 9, color: dark, alignRight: true });
  drawText(`Booking ID: ${data.bookingId}`, 545, 762, { font: 'F1', size: 9, color: muted, alignRight: true });
  const dateStr = new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' });
  drawText(`Date: ${dateStr}`, 545, 749, { font: 'F1', size: 9, color: muted, alignRight: true });

  drawLine(50, 734, 545, 734, goldColor, 1.2);
  drawLine(50, 731, 545, 731, emerald, 0.5);

  // 4. Two-Column Info Cards (Billed To + Booking Details)
  const cardTop = 710;
  const cardHeight = 96;
  const cardBottom = cardTop - cardHeight;

  fillRect(50, cardBottom, 238, cardHeight, softBg);
  strokeRect(50, cardBottom, 238, cardHeight, borderCol);

  fillRect(302, cardBottom, 243, cardHeight, softBg);
  strokeRect(302, cardBottom, 243, cardHeight, borderCol);

  // Left Card: Billed To
  drawText('BILLED TO', 64, cardTop - 18, { font: 'F2', size: 8.5, color: goldText });
  drawText(data.customerName || 'Valued Customer', 64, cardTop - 36, {
    font: 'F2',
    size: 11.5,
    color: dark,
  });
  if (data.customerPhone) {
    drawText(`Mobile: ${data.customerPhone}`, 64, cardTop - 54, {
      font: 'F1',
      size: 9.5,
      color: muted,
    });
  }
  if (data.customerEmail) {
    drawText(`Email: ${data.customerEmail}`, 64, cardTop - 69, {
      font: 'F1',
      size: 9.5,
      color: muted,
    });
  }

  // Right Card: Booking Info
  const serviceLabel =
    data.serviceType.toLowerCase() === 'outstation'
      ? 'Outstation Chauffeur'
      : 'City Acting Driver';
  const tripLabel = data.tripType === 'round_trip' ? 'Round Trip' : 'One-Way';

  drawText('BOOKING DETAILS', 316, cardTop - 18, { font: 'F2', size: 8.5, color: goldText });
  drawText(`Service: ${serviceLabel} (${tripLabel})`, 316, cardTop - 36, {
    font: 'F2',
    size: 9.5,
    color: dark,
  });
  drawText(`Schedule: ${data.scheduledStartTime}`, 316, cardTop - 52, {
    font: 'F1',
    size: 9,
    color: muted,
  });
  drawText(`Duration: ${data.durationLabel}`, 316, cardTop - 66, {
    font: 'F1',
    size: 9,
    color: muted,
  });
  if (data.vehicleInfo) {
    drawText(`Vehicle: ${data.vehicleInfo}`, 316, cardTop - 80, {
      font: 'F1',
      size: 9,
      color: muted,
    });
  }

  // 5. Route / Locations Card
  let y = cardBottom - 20;
  const pickupLines = wrapText(data.pickupAddress, 74);
  const dropLines = data.dropAddress ? wrapText(data.dropAddress, 74) : [];
  const routeBoxHeight =
    26 + pickupLines.length * 13 + (dropLines.length ? 18 + dropLines.length * 13 : 0) + 12;
  const routeBottom = y - routeBoxHeight;

  fillRect(50, routeBottom, 495, routeBoxHeight, softBg);
  strokeRect(50, routeBottom, 495, routeBoxHeight, borderCol);

  let ry = y - 18;
  drawText('PICKUP LOCATION', 64, ry, { font: 'F2', size: 8.5, color: goldText });
  ry -= 14;
  for (const line of pickupLines) {
    drawText(line, 64, ry, { font: 'F1', size: 9.5, color: dark });
    ry -= 13;
  }

  if (dropLines.length > 0) {
    ry -= 6;
    drawText('DROP LOCATION', 64, ry, { font: 'F2', size: 8.5, color: goldText });
    ry -= 14;
    for (const line of dropLines) {
      drawText(line, 64, ry, { font: 'F1', size: 9.5, color: dark });
      ry -= 13;
    }
  }

  // 6. Clean Fare Breakdown Table
  y = routeBottom - 26;
  fillRect(50, y - 22, 495, 22, emerald);
  drawText('DESCRIPTION', 64, y - 15, { font: 'F2', size: 8.5, color: [1, 1, 1] });
  drawText('AMOUNT (INR)', 531, y - 15, {
    font: 'F2',
    size: 8.5,
    color: [1, 1, 1],
    alignRight: true,
  });

  y -= 22;

  const addLineItem = (desc: string, amount: number) => {
    y -= 24;
    drawText(desc, 64, y + 6, { font: 'F1', size: 9.5, color: dark });
    drawText(`INR ${amount.toFixed(2)}`, 531, y + 6, {
      font: 'F1',
      size: 9.5,
      color: dark,
      alignRight: true,
    });
    drawLine(50, y, 545, y, borderCol, 0.6);
  };

  addLineItem(`${serviceLabel} — ${tripLabel} (${data.durationLabel})`, Number(data.baseAmount || 0));
  if (data.discountAmount && data.discountAmount > 0) {
    addLineItem('Multi-Day / Promotional Discount', -Number(data.discountAmount));
  }
  addLineItem('Applicable Tax (GST 5%)', Number(data.taxAmount || 0));

  // Total Bar
  y -= 32;
  fillRect(50, y, 495, 28, softBg);
  drawLine(50, y + 28, 545, y + 28, goldColor, 1);
  drawLine(50, y, 545, y, emerald, 1);
  drawText(
    data.paymentMethod ? `TOTAL AMOUNT (${data.paymentMethod.toUpperCase()})` : 'TOTAL AMOUNT',
    64,
    y + 10,
    { font: 'F2', size: 10.5, color: emerald },
  );
  drawText(`INR ${Number(data.totalAmount || 0).toFixed(2)}`, 531, y + 10, {
    font: 'F2',
    size: 11.5,
    color: emerald,
    alignRight: true,
  });

  // 7. Letterhead Footer
  drawLine(50, 74, 545, 74, goldColor, 0.9);
  drawText(
    'DRIVONIX Driver & Valet Services  |  11-3-357/16/4/A, Parsigutta, Secunderabad, Hyderabad, Telangana, India',
    68,
    56,
    { font: 'F1', size: 8.5, color: muted },
  );
  drawText(
    '24/7 Helpline: +91 77996 67934  |  Email: drivonix2@gmail.com  |  Computer-generated invoice',
    112,
    43,
    { font: 'F1', size: 8.5, color: muted },
  );
  fillRect(0, 0, 595, 6, emerald);

  // Assemble PDF 1.4 binary chunks
  const streamBuf = Buffer.from(ops.join('\n'), 'utf8');
  const xObjectDict = logo
    ? '/XObject << /Im1 7 0 R >> /ExtGState << /GS1 << /Type /ExtGState /ca 0.07 >> >>'
    : '';

  const objBuffers: Buffer[] = [
    Buffer.from('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n', 'utf8'),
    Buffer.from('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n', 'utf8'),
    Buffer.from(
      `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> ${xObjectDict} >> >>\nendobj\n`,
      'utf8',
    ),
    Buffer.concat([
      Buffer.from(`4 0 obj\n<< /Length ${streamBuf.length} >>\nstream\n`, 'utf8'),
      streamBuf,
      Buffer.from('\nendstream\nendobj\n', 'utf8'),
    ]),
    Buffer.from('5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n', 'utf8'),
    Buffer.from('6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n', 'utf8'),
  ];

  if (logo) {
    const smaskRef = logo.alphaDeflated ? '/SMask 8 0 R ' : '';
    objBuffers.push(
      Buffer.concat([
        Buffer.from(
          `7 0 obj\n<< /Type /XObject /Subtype /Image /Width ${logo.width} /Height ${logo.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode ${smaskRef}/Length ${logo.rgbDeflated.length} >>\nstream\n`,
          'utf8',
        ),
        logo.rgbDeflated,
        Buffer.from('\nendstream\nendobj\n', 'utf8'),
      ]),
    );
    if (logo.alphaDeflated) {
      objBuffers.push(
        Buffer.concat([
          Buffer.from(
            `8 0 obj\n<< /Type /XObject /Subtype /Image /Width ${logo.width} /Height ${logo.height} /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode /Length ${logo.alphaDeflated.length} >>\nstream\n`,
            'utf8',
          ),
          logo.alphaDeflated,
          Buffer.from('\nendstream\nendobj\n', 'utf8'),
        ]),
      );
    }
  }

  const header = Buffer.from('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n', 'latin1');
  const parts: Buffer[] = [header];
  const offsets: number[] = [0];
  let cursor = header.length;

  for (const objBuf of objBuffers) {
    offsets.push(cursor);
    parts.push(objBuf);
    cursor += objBuf.length;
  }

  const xrefOffset = cursor;
  let xref = `xref\n0 ${objBuffers.length + 1}\n`;
  xref += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${objBuffers.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  parts.push(Buffer.from(xref, 'utf8'));

  return Buffer.concat(parts);
}
