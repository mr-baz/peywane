const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db'); // PostgreSQL connection pool

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USER_COLUMNS = 'id, username, email, google_id';

// Helper function to create a JWT token
const createToken = (userId) => {
    return jwt.sign({ userId }, process.env.JWT_SECRET, {
        algorithm: 'HS256',
        expiresIn: '24h',
    });
};

const validateCredentials = (body) => {
    if (!body || typeof body !== 'object') return null;
    const { email, password } = body;
    if (typeof email !== 'string' || typeof password !== 'string') return null;
    const normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail.length === 0 || normalizedEmail.length > 254 || !EMAIL_RE.test(normalizedEmail)) {
        return null;
    }
    if (password.length === 0 || password.length > 72) return null;
    return { email: normalizedEmail, password };
};

// Traditional Sign Up Controller
exports.signup = async (req, res) => {
    const credentials = validateCredentials(req.body);
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';

    if (
        !credentials ||
        credentials.password.length < 8 ||
        username.length < 3 ||
        username.length > 50
    ) {
        return res.status(400).json({ error: 'Invalid input' });
    }

    const { email, password } = credentials;

    try {
        // Check if the user already exists
        const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
        if (existingUser.rows.length > 0) {
            return res.status(400).json({ error: 'User already exists' });
        }

        // Hash the password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Insert new user into the database
        const newUser = await pool.query(
            'INSERT INTO users (username, email, password) VALUES ($1, $2, $3) RETURNING id, username, email',
            [username, email, hashedPassword]
        );

        // Create a token and send it
        const token = createToken(newUser.rows[0].id);
        res.json({ token });

    } catch (err) {
        if (err.code === '23505') {
            return res.status(400).json({ error: 'User already exists' });
        }
        console.error(err.message);
        res.status(500).json({ error: 'Server error' });
    }
};

// Traditional Sign In Controller
exports.signin = async (req, res) => {
    const credentials = validateCredentials(req.body);
    if (!credentials) {
        return res.status(400).json({ error: 'Invalid credentials' });
    }

    const { email, password } = credentials;

    try {
        // Check if the user exists
        const user = await pool.query(
            'SELECT id, password FROM users WHERE email = $1',
            [email]
        );
        if (user.rows.length === 0) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        // Compare the password
        const validPassword = await bcrypt.compare(password, user.rows[0].password);
        if (!validPassword) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        // Create a token and send it
        const token = createToken(user.rows[0].id);
        res.json({ token });

    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: 'Server error' });
    }
};

// Protected route example
exports.protectedRoute = async (req, res) => {
    try {
        const authHeader = req.headers.authorization || '';
        const [scheme, token] = authHeader.split(' ');
        if (scheme !== 'Bearer' || !token) {
            return res.status(401).json({ error: 'Access denied' });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
        if (!decoded || !Number.isInteger(decoded.userId)) {
            return res.status(403).json({ error: 'Invalid token' });
        }

        const user = await pool.query(
            `SELECT ${USER_COLUMNS} FROM users WHERE id = $1`,
            [decoded.userId]
        );
        if (user.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({ message: 'Protected data', user: user.rows[0] });
    } catch (err) {
        res.status(401).json({ error: 'Authorization failed' });
    }
};
