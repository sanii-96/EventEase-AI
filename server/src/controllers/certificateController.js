import * as certificateService from '../services/certificateService.js';

export const getCertificate = async (req, res, next) => {
  try {
    const { id: registrationId } = req.params;
    const cert = await certificateService.getCertificateForUser(
      registrationId,
      req.user._id,
      req.user.role
    );

    res.status(200).json({
      success: true,
      certificate: cert,
    });
  } catch (error) {
    next(error);
  }
};

export const downloadCertificatePdf = async (req, res, next) => {
  try {
    const { id: registrationId } = req.params;
    const { cert, pdfBuffer } = await certificateService.buildCertificatePdf(
      registrationId,
      req.user._id,
      req.user.role
    );

    const safeFileName = `EventEase-Certificate-${cert.usn || cert.certificateId}.pdf`.replace(
      /[^a-zA-Z0-9._-]/g,
      '_'
    );

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFileName}"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.status(200).send(pdfBuffer);
  } catch (error) {
    next(error);
  }
};
