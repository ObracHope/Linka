const express = require('express');
const { auth } = require('../../middleware/auth');
const upload = require('../../middleware/upload');
const uploadController = require('../../controllers/uploadController');

const router = express.Router();

router.get('/info', uploadController.getUploadInfo);
router.post('/', auth, upload.single('file'), uploadController.uploadFile);

module.exports = router;
