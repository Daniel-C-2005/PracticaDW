const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.post(
  '/register',
  [
    body('nombre').trim().notEmpty().withMessage('El nombre es obligatorio.'),
    body('correo').isEmail().withMessage('Correo invalido.').normalizeEmail(),
    body('contrasena').isLength({ min: 8 }).withMessage('La contrasena debe tener al menos 8 caracteres.')
  ],
  authController.register
);

router.post(
  '/login',
  [
    body('correo').isEmail().withMessage('Correo invalido.').normalizeEmail(),
    body('contrasena').notEmpty().withMessage('La contrasena es obligatoria.')
  ],
  authController.login
);

router.post('/logout', authMiddleware, authController.logout);
router.get('/me', authMiddleware, authController.me);

module.exports = router;
