const express = require('express');
const { z } = require('zod');
const { auth, requireRole } = require('../../middleware/auth');
const validate = require('../../middleware/validation');
const jobController = require('../../controllers/jobController');

const router = express.Router();

const jobSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(10),
  requirements: z.string().optional(),
  job_type: z.enum(['full_time', 'part_time', 'contract', 'internship', 'remote']).optional(),
  salary_min: z.number().optional(),
  salary_max: z.number().optional(),
  location: z.string().optional(),
  application_deadline: z.string().optional(),
});

const applySchema = z.object({
  cv_url: z.string().url(),
  cover_letter: z.string().optional(),
  expected_salary: z.number().optional(),
});

router.get('/', jobController.listJobs);
router.get('/applications/me', auth, jobController.listMyApplications);
router.get('/:id', jobController.getJob);
router.post('/', auth, requireRole('employer', 'seller', 'buyer'), validate(jobSchema), jobController.createJob);
router.post('/:id/apply', auth, validate(applySchema), jobController.applyForJob);

module.exports = router;
