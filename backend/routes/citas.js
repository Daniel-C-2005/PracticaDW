const express = require('express');
const { body, param } = require('express-validator');
const citasController = require('../controllers/citasController');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.get('/', citasController.getMisCitas);
router.get('/:id', [param('id').isInt().withMessage('ID de cita invalido.')], citasController.getCitaById);
router.post(
  '/crear',
  [
    body('id_medico').isInt({ min: 1 }).withMessage('ID de medico invalido.'),
    body('fecha').isISO8601().withMessage('Fecha invalida. Formato esperado YYYY-MM-DD.'),
    body('hora')
      .matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/)
      .withMessage('Hora invalida. Formato esperado HH:mm o HH:mm:ss.')
  ],
  citasController.crearCita
);

router.put('/:id', [param('id').isInt().withMessage('ID de cita invalido.')], citasController.actualizarCita);
router.delete('/:id/cancelar', [param('id').isInt().withMessage('ID de cita invalido.')], citasController.cancelarCita);

module.exports = router;
