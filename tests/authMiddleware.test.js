const jwt = require('jsonwebtoken');
const { authenticateToken } = require('../middleware/authMiddleware');

const SECRET = 'test-secret';
process.env.JWT_SECRET = SECRET;

const mockRes = () => {
    const res = {};
    res.status = jest.fn(() => res);
    res.json = jest.fn(() => res);
    return res;
};

describe('authenticateToken', () => {
    test('accepts a valid HS256 Bearer token and sets req.user', () => {
        const token = jwt.sign({ userId: 7 }, SECRET, { algorithm: 'HS256' });
        const req = { header: () => `Bearer ${token}` };
        const res = mockRes();
        const next = jest.fn();

        authenticateToken(req, res, next);

        expect(next).toHaveBeenCalled();
        expect(req.user).toEqual({ userId: 7 });
    });

    test('rejects a raw token without Bearer scheme', () => {
        const token = jwt.sign({ userId: 7 }, SECRET, { algorithm: 'HS256' });
        const req = { header: () => token };
        const res = mockRes();
        const next = jest.fn();

        authenticateToken(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(next).not.toHaveBeenCalled();
    });

    test('rejects tokens with an unexpected algorithm', () => {
        const token = jwt.sign({ userId: 7 }, SECRET, { algorithm: 'HS384' });
        const req = { header: () => `Bearer ${token}` };
        const res = mockRes();
        const next = jest.fn();

        authenticateToken(req, res, next);

        expect(res.status).toHaveBeenCalledWith(403);
        expect(next).not.toHaveBeenCalled();
    });

    test('rejects tokens with a non-integer userId', () => {
        const token = jwt.sign({ userId: '7' }, SECRET, { algorithm: 'HS256' });
        const req = { header: () => `Bearer ${token}` };
        const res = mockRes();
        const next = jest.fn();

        authenticateToken(req, res, next);

        expect(res.status).toHaveBeenCalledWith(403);
        expect(next).not.toHaveBeenCalled();
    });
});
