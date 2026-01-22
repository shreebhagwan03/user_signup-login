const User = require("../models/User");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const Joi = require("joi");

const signupController = async (req, res) => {
    const { userName, firstName, lastName, email, password, url, dob } = req.body;

    const signupSchema = Joi.object({
        userName: Joi.string().alphanum().min(3).max(30).required(),
        firstName: Joi.string().max(20).required(),
        lastName: Joi.string().max(20).required(),
        dob: Joi.date().less("now").required(),
        email: Joi.string().email().required(),
        password: Joi.string().min(6).max(20).required(),
        url: Joi.string().uri().required(),
    });

    const { error } = signupSchema.validate(req.body);
    
    if (error) {
        return res.status(400).json({ message: error.details[0].message });
    }

    try {
        const exists = await User.findOne({ email });
        if (exists) {
            return res.status(400).json({ message: "User already exists" });
        }

        const newUser = await new User({ userName, firstName, lastName, email, password, url, dob }).save();

        const token = jwt.sign({ userId: newUser._id, email: newUser.email }, process.env.JWT_SECRET, {
            expiresIn: "1h",
        });

        res.cookie("Authorization", `Bearer ${token}`, { httpOnly: true });

        res.status(201).json({ message: "Signed up successfully", user: newUser, token });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};

const signinController = async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await User.findOne({ email }).select("+password");

        if (!user) return res.status(404).json({ message: "User not found" });

        const validPass = await bcrypt.compare(password, user.password);
        if (!validPass) return res.status(400).json({ message: "Invalid password" });

        const token = jwt.sign({ userId: user._id, email: user.email }, process.env.JWT_SECRET, {
            expiresIn: "1h",
        });

        res.cookie("Authorization", `Bearer ${token}`, { httpOnly: true });
        res.json({ message: "Login successful", user, token });
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};

module.exports = { signupController, signinController };
