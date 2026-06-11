const express = require('express');
const locationController = require('../../controllers/locationController');

const router = express.Router();

router.get('/regions', locationController.getRegions);
router.get('/regions/:region_id/districts', locationController.getDistrictsByRegion);
router.get('/districts/:district_id/wards', locationController.getWardsByDistrict);
router.get('/wards/:ward_id/streets', locationController.getStreetsByWard);
router.get('/search', locationController.searchLocations);

module.exports = router;
