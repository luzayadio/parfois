
const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth');

/* validação de params */
const {body} = require('express-validator');
const validatorUser = [
  body('name').not().isEmpty().withMessage('O nome é obrigatório'),
  body('email').isEmail().withMessage('Introduza um email válido'),
  body('password').isLength({min: 8}).withMessage('Senha deve ter 8 caracteres ou mais').isStrongPassword()
    .withMessage('Senha deve conter pelo menos uma letra minúscula, uma minúscula e um caracter especial'),
  body('phone').isMobilePhone().withMessage('O número de telefone é inválido')
];
const validatorPassword = [
  body('newPassword').isLength({min: 8}).withMessage('Senha deve ter 8 caracteres ou mais').isStrongPassword()
  .withMessage('Senha deve conter pelo menos uma letra minúscula, uma minúscula e um caracter especial'),
]

router.post('/login', authController.login);

router.get('/verify-token', authController.verifyToken);

router.post('/register', validatorUser, authController.register);

router.post('/forgot-password', authController.forgotPassword);

router.post('/verify-otp', authController.verifyResetOtp);

router.post('/reset-password', validatorPassword, authController.resetPassword);

module.exports = router;