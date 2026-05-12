const express = require('express');
const medicosController = require('../controllers/medicosController');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.get('/', authMiddleware, medicosController.getMedicos);
router.get('/:id', authMiddleware, medicosController.getMedicoById);
router.get('/:id/horarios', authMiddleware, medicosController.getHorariosByMedico);
router.get('/:id/disponibilidad', authMiddleware, medicosController.getDisponibilidadByFecha);

module.exports = router;
