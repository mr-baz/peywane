const jwt = require('jsonwebtoken');

exports.authenticateToken = (req, res, next) => {
    const authHeader = req.header('Authorization') || '';
    const [scheme, token] = authHeader.split(' ');
    if (scheme !== 'Bearer' || !token) {
        return res.status(401).json({ error: 'Access denied' });
    }

    jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] }, (err, payload) => {
        if (err || !payload || !Number.isInteger(payload.userId)) {
            return res.status(403).json({ error: 'Invalid token' });
        }
        req.user = { userId: payload.userId };
        next();
    });
};
