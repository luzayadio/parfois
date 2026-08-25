const { validationResult } = require('express-validator');
const { User } = require('../models/user');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config()
const { Token } = require('../models/token');
const mailSender = require('../helpers/email_sender');

exports.register = async function (req, res) {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
        const errorMessages = errors.array().map((error) => ({
            field: error.path,
            message: error.msg,
        }));

        return res.status(400).json({ errors: errorMessages });
    }
    try {
        let user = new User({
            ...req.body,
            passwordHash: bcrypt.hashSync(req.body.password, 8)
        });

        user = await user.save();
        if (!user) {
            return res.status(500).json({
                type: 'Internal Server Error',
                message: 'Não foi possível criar o utilizador'
            });
        }

        return res.status(201).json(user);
    } catch (error) {
        console.error(error)
        if (error.message.includes('email_1 dup key')) {
            return res.status(409).json({ type: 'AuthError', message: 'User with that email already exists.' });
        }
        return res.status(500).json({ type: error.name, message: error.message });
    }
}

exports.login = async function (req, res) {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });

        if (!user) {
            res.status(404).json({ message: 'Utilizador não encontrado\nVerifique os seus dados e tente novamente.' });
        }
        if (!bcrypt.compareSync(password, user.passwordHash)) {
            return res.status(400).json({ message: 'Palavra passe incorreta.' });
        }

        console.log(process.env.ACCESS_TOKEN_SECRET);
        console.log(process.env.REFRESH_TOKEN_SECRET);

        const accessToken = jwt.sign(
            { id: user.id, isAdmin: user.isAdmin },
            process.env.ACCESS_TOKEN_SECRET,
            { expiresIn: '24h' },
        );

        const refreshToken = jwt.sign(
            { id: user.id, isAdmin: user.isAdmin },
            process.env.REFRESH_TOKEN_SECRET,
            { expiresIn: '60d' },
        );

        const token = await Token.findOne({ userId: user.id });
        if (token) await token.deleteOne();
        await new Token({
            userId: user.id, accessToken, refreshToken
        }).save();

        user.passwordHash = undefined;
        return res.json({
            ...user._doc,
            accessToken
        });
    } catch (error) {
        console.error(error)
        return res.status(500).json({ type: error.name, message: error.message });
    }
}

exports.verifyToken = async function (req, res) {
    try {
        let accessToken = req.headers.authorization;
        if (!accessToken) return res.json(false);

        accessToken = accessToken.replace('Bearer', '').trim();

        const token = await Token.findOne({ accessToken });
        if (!token) return res.json(false);

        const tokenData = jwt.decode(token.refreshToken);
        const user = await User.findById(tokenData.id);
        if (!user) return res.json(false);

        const isValid = jwt.verify(token.refreshToken, proccess.env.REFRESH_TOKEN_SECRET);
        return res.json(true);
    } catch (error) {
        console.error(error)
        return res.status(500).json({ type: error.name, message: error.message });
    }
}

exports.forgotPassword = async function (req, res) {
    try {
        const { email } = req.body;
        const user = await User.findOne({ email })
        if (!user) {
            return res
                .status(404)
                .json({ message: 'User with that email does not exist!' })
        }

        const otp = Math.floor(1000 + Math.random() * 9000);

        user.resetPasswordOtp = otp;
        user.resetPasswordExpirees = Date.now() + 600000;

        await user.save();

        const response = await mailSender.sendMail(
            user.email,
            'Password Reset OTP',
            `Your OTP for password reset is: ${otp}`
        )

        return res.json({ message: response })
    } catch (error) {
        console.error(error)
        return res.status(500).json({ type: error.name, message: error.message });
    }
}

exports.verifyResetOtp = async function (req, res) {
    try {
        const { email, otp } = req.body;
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: 'User not found!' })
        }

        // if (user.resetPasswordOtp !== +otp || Date.now() > user.resetPasswordExpirees) {
        if (user.resetPasswordOtp !== +otp) {
            return res.status(401).json({ message: 'Invalid OTP!' })
        } else if (Date.now() > user.resetPasswordExpirees) {
            return res.status(401).json({ message: 'Expired OTP!' })
        }
        user.resetPasswordOtp = 1;
        user.resetPasswordExpirees = undefined;

        await user.save();
        return res.json({ message: 'OTP confirmed successfully.' })
    } catch (error) {
        console.error(error)
        return res.status(500).json({ type: error.name, message: error.message })
    }
}

exports.resetPassword = async function (req, res) {
    try {
        const errors = validationResult(req)
        if (!errors.isEmpty()) {
            const errorMessages = errors.array().map((error) => ({
                field: error.path,
                message: error.msg,
            }));

            return res.status(400).json({ errors: errorMessages });
        }
        const { email, newPassword } = req.body;
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: 'User not founded!' })
        }

        if (user.resetPasswordOtp !== 1) {
            return res.status(401).json({ message: 'Confirm OTP before reseting password!' })
        }

        user.passwordHash = bcrypt.hashSync(newPassword, 8);
        user.resetPasswordOtp = undefined;
        await user.save();

        return res.json({ message: 'Password reset successfully.' })
    } catch (error) {
        console.error(error)
        return res.status(500).json({ type: error.name, message: error.message })
    }
}