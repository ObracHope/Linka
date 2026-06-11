const { v4: uuidv4 } = require('uuid');
const db = require('../config/database');
const { slugify, paginate, apiResponse } = require('../utils/helpers');

exports.listJobs = async (req, res) => {
  const { page, limit, offset } = paginate(req.query.page, req.query.limit);
  const { q, location, job_type } = req.query;

  const conditions = ['j.is_active = TRUE'];
  const params = [];
  let i = 1;

  if (q) {
    conditions.push(`(j.title ILIKE $${i} OR j.description ILIKE $${i})`);
    params.push(`%${q}%`);
    i++;
  }
  if (location) {
    conditions.push(`j.location ILIKE $${i++}`);
    params.push(`%${location}%`);
  }
  if (job_type) {
    conditions.push(`j.job_type = $${i++}`);
    params.push(job_type);
  }

  const where = `WHERE ${conditions.join(' AND ')}`;
  const countResult = await db.query(`SELECT COUNT(*) FROM jobs j ${where}`, params);
  const total = parseInt(countResult.rows[0].count, 10);

  params.push(limit, offset);
  const result = await db.query(
    `SELECT j.*, u.full_name AS employer_name
     FROM jobs j JOIN users u ON u.id = j.employer_id
     ${where}
     ORDER BY j.created_at DESC
     LIMIT $${i++} OFFSET $${i}`,
    params
  );

  return apiResponse(res, {
    data: { jobs: result.rows },
    meta: { page, limit, total, pages: Math.ceil(total / limit) },
  });
};

exports.getJob = async (req, res) => {
  const result = await db.query(
    `SELECT j.*, u.full_name AS employer_name, u.rating AS employer_rating
     FROM jobs j JOIN users u ON u.id = j.employer_id
     WHERE j.id = $1 AND j.is_active = TRUE`,
    [req.params.id]
  );
  if (!result.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'Job not found' });
  }
  return apiResponse(res, { data: result.rows[0] });
};

exports.createJob = async (req, res) => {
  const { title, description, requirements, job_type, salary_min, salary_max, location, application_deadline } =
    req.body;
  const slug = `${slugify(title)}-${Date.now()}`;

  const result = await db.query(
    `INSERT INTO jobs (employer_id, title, slug, description, requirements, job_type, salary_min, salary_max, location, application_deadline)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
    [req.userId, title, slug, description, requirements, job_type, salary_min, salary_max, location, application_deadline]
  );

  return apiResponse(res, { status: 201, data: result.rows[0], message: 'Job posted' });
};

exports.applyForJob = async (req, res) => {
  const { cv_url, cover_letter, expected_salary } = req.body;
  const jobId = req.params.id;

  const jobResult = await db.query('SELECT id FROM jobs WHERE id = $1 AND is_active = TRUE', [jobId]);
  if (!jobResult.rows.length) {
    return apiResponse(res, { status: 404, success: false, message: 'Job not found' });
  }

  if (!cv_url) {
    return apiResponse(res, { status: 400, success: false, message: 'CV URL is required' });
  }

  try {
    const result = await db.query(
      `INSERT INTO job_applications (id, job_id, applicant_id, cv_url, cover_letter, status)
       VALUES ($1, $2, $3, $4, $5, 'submitted') RETURNING *`,
      [uuidv4(), jobId, req.userId, cv_url, cover_letter]
    );
    return apiResponse(res, { status: 201, data: result.rows[0], message: 'Application submitted' });
  } catch (err) {
    if (err.code === '23505') {
      return apiResponse(res, { status: 400, success: false, message: 'You already applied for this job' });
    }
    throw err;
  }
};

exports.listMyApplications = async (req, res) => {
  const result = await db.query(
    `SELECT a.*, j.title AS job_title, j.location
     FROM job_applications a
     JOIN jobs j ON j.id = a.job_id
     WHERE a.applicant_id = $1
     ORDER BY a.applied_at DESC`,
    [req.userId]
  );
  return apiResponse(res, { data: result.rows });
};
