// Lightweight, zero-dependency PDF 1.4 generator for EventEase AI Certificates

const escapePdfText = (str) =>
  String(str || '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, ' ');

export const generateCertificatePdfBuffer = ({
  certificateId,
  studentName,
  usn,
  eventName,
  eventDate,
  issuedAt,
  organizer = 'EventEase AI Campus',
}) => {
  const formattedEventDate = eventDate
    ? new Date(eventDate).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'N/A';

  const formattedIssuedDate = issuedAt
    ? new Date(issuedAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

  // Landscape A4: 841.89 x 595.28 pt
  const W = 841.89;
  const H = 595.28;

  const centerX = (text, fontSize) => {
    // Approximate average Helvetica char width ~0.5 * fontSize
    const estWidth = text.length * fontSize * 0.48;
    return Math.max(60, (W - estWidth) / 2);
  };

  const title = 'CERTIFICATE OF PARTICIPATION';
  const subtitle = 'EVENTEASE AI - SMART COLLEGE EVENT MANAGEMENT SYSTEM';
  const presentedTo = 'This is to proudly certify that';
  const nameLine = escapePdfText(studentName);
  const usnLine = usn ? `USN: ${escapePdfText(usn)}` : 'Verified Campus Participant';
  const bodyLine1 = 'has actively participated in and successfully attended the event';
  const eventLine = escapePdfText(eventName);
  const dateLine = `Held on ${escapePdfText(formattedEventDate)}  |  Organized by ${escapePdfText(organizer)}`;

  const commands = [
    // Outer indigo border
    '0.26 0.22 0.79 RG',
    '4 w',
    `28 28 ${W - 56} ${H - 56} re S`,
    // Inner subtle border
    '0.50 0.52 0.96 RG',
    '1.5 w',
    `40 40 ${W - 80} ${H - 80} re S`,
    // Header accent bar
    '0.94 0.95 1.00 rg',
    `41 465 ${W - 82} 89 re f`,
    // Top Brand Subtitle
    'BT',
    '/F2 11 Tf',
    '0.26 0.22 0.79 rg',
    `${centerX(subtitle, 11).toFixed(2)} 525 Td`,
    `(${escapePdfText(subtitle)}) Tj`,
    'ET',
    // Main Title
    'BT',
    '/F2 28 Tf',
    '0.06 0.09 0.16 rg',
    `${centerX(title, 28).toFixed(2)} 485 Td`,
    `(${title}) Tj`,
    'ET',
    // Presented To
    'BT',
    '/F1 14 Tf',
    '0.28 0.33 0.41 rg',
    `${centerX(presentedTo, 14).toFixed(2)} 415 Td`,
    `(${presentedTo}) Tj`,
    'ET',
    // Student Name
    'BT',
    '/F2 26 Tf',
    '0.26 0.22 0.79 rg',
    `${centerX(nameLine, 26).toFixed(2)} 365 Td`,
    `(${nameLine}) Tj`,
    'ET',
    // USN Badge Text
    'BT',
    '/F2 13 Tf',
    '0.06 0.09 0.16 rg',
    `${centerX(usnLine, 13).toFixed(2)} 335 Td`,
    `(${usnLine}) Tj`,
    'ET',
    // Divider line under student name
    '0.80 0.84 0.90 RG',
    '1 w',
    '220 318 m 622 318 l S',
    // Participation statement
    'BT',
    '/F1 14 Tf',
    '0.28 0.33 0.41 rg',
    `${centerX(bodyLine1, 14).toFixed(2)} 285 Td`,
    `(${bodyLine1}) Tj`,
    'ET',
    // Event Name
    'BT',
    '/F2 20 Tf',
    '0.06 0.09 0.16 rg',
    `${centerX(eventLine, 20).toFixed(2)} 245 Td`,
    `(${eventLine}) Tj`,
    'ET',
    // Date & Organizer
    'BT',
    '/F1 12 Tf',
    '0.39 0.45 0.55 rg',
    `${centerX(dateLine, 12).toFixed(2)} 210 Td`,
    `(${dateLine}) Tj`,
    'ET',
    // Bottom Signatures & Metadata
    '0.60 0.65 0.75 RG',
    '1 w',
    '90 115 m 270 115 l S',
    '570 115 m 750 115 l S',
    'BT',
    '/F2 11 Tf',
    '0.06 0.09 0.16 rg',
    '125 97 Td',
    '(Event Coordinator) Tj',
    'ET',
    'BT',
    '/F2 11 Tf',
    '0.06 0.09 0.16 rg',
    '595 97 Td',
    '(EventEase AI Verified) Tj',
    'ET',
    // Issue Date & Certificate ID
    'BT',
    '/F1 10 Tf',
    '0.39 0.45 0.55 rg',
    `90 62 Td`,
    `(Issued On: ${escapePdfText(formattedIssuedDate)}) Tj`,
    'ET',
    'BT',
    '/F1 10 Tf',
    '0.39 0.45 0.55 rg',
    `540 62 Td`,
    `(Certificate ID: ${escapePdfText(certificateId)}) Tj`,
    'ET',
  ];

  const streamContent = commands.join('\n');
  const streamLength = Buffer.byteLength(streamContent, 'utf8');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n`,
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamLength} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];

  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';

  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }

  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
};
