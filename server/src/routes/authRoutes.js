const express = require('express');
const { body } = require('express-validator');
const { adminLogin, getCurrentAdmin } = require('../controllers/authController');
const requireAdmin = require('../middleware/requireAdmin');

const router = express.Router();

// Validation rules for admin login
const loginValidation = [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
];

// Admin login
router.post('/admin/login', loginValidation, adminLogin);

// Get current admin (protected)
router.get('/admin/me', requireAdmin, getCurrentAdmin);

module.exports = router;

