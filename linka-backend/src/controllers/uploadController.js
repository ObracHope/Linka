const { apiResponse } = require('../utils/helpers');
const { uploadFile, ALLOWED } = require('../services/storageService');

exports.uploadFile = async (req, res) => {
  const type = req.query.type || req.body.type;
  if (!type || !ALLOWED[type]) {
    return apiResponse(res, {
      status: 400,
      success: false,
      message: 'type required: product_image or cv',
    });
  }

  const file = req.file;
  if (!file) {
    return apiResponse(res, { status: 400, success: false, message: 'file field required' });
  }

  try {
    const result = await uploadFile(file, type, req.userId);
    return apiResponse(res, {
      status: 201,
      data: result,
      message: 'File uploaded',
    });
  } catch (err) {
    return apiResponse(res, {
      status: err.status || 500,
      success: false,
      message: err.message,
    });
  }
};

exports.getUploadInfo = (_req, res) => {
  return apiResponse(res, {
    data: {
      types: Object.keys(ALLOWED).map((type) => ({
        type,
        max_mb: ALLOWED[type].maxBytes / 1024 / 1024,
        mimes: ALLOWED[type].mimes,
      })),
      endpoint: 'POST /api/v1/uploads?type=product_image|cv',
      field: 'file',
    },
  });
};
