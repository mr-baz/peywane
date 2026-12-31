jest.mock('../config/db', () => ({
    query: jest.fn(),
}));
jest.mock('bcrypt', () => ({
    hash: jest.fn(),
    compare: jest.fn(),
}));

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { signup, signin, protectedRoute } = require('../controllers/authController');

const SECRET = 'test-secret';
process.env.JWT_SECRET = SECRET;

const mockRes = () => {
    const res = {};
    res.status = jest.fn(() => res);
    res.json = jest.fn(() => res);
    return res;
};

describe('authController validation', () => {
    beforeEach(() => {
        pool.query.mockReset();
        bcrypt.hash.mockReset();
        bcrypt.compare.mockReset();
    });

    test('signup rejects short passwords before touching the database', async () => {
        const req = {
            body: { username: 'user', email: 'user@example.com', password: 'short' },
        };
        const res = mockRes();

        await signup(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(pool.query).not.toHaveBeenCalled();
    });

    test('signup hashes password and returns a token', async () => {
        pool.query
            .mockResolvedValueOnce({ rows: [] })
            .mockResolvedValueOnce({ rows: [{ id: 9, username: 'user', email: 'user@example.com' }] });
        bcrypt.hash.mockResolvedValue('hashed');
        const req = {
            body: { username: 'user', email: ' USER@Example.com ', password: 'password123' },
        };
        const res = mockRes();

        await signup(req, res);

        expect(bcrypt.hash).toHaveBeenCalledWith('password123', 12);
        expect(pool.query.mock.calls[1][1]).toEqual(['user', 'user@example.com', 'hashed']);
        const token = res.json.mock.calls[0][0].token;
        expect(jwt.verify(token, SECRET, { algorithms: ['HS256'] }).userId).toBe(9);
    });

    test('signin does not require a minimum password length for existing users', async () => {
        pool.query.mockResolvedValue({ rows: [{ id: 3, password: 'hash' }] });
        bcrypt.compare.mockResolvedValue(true);
        const req = { body: { email: 'user@example.com', password: 'old1' } };
        const res = mockRes();

        await signin(req, res);

        expect(bcrypt.compare).toHaveBeenCalledWith('old1', 'hash');
        expect(res.json).toHaveBeenCalledWith({ token: expect.any(String) });
    });

    test('protectedRoute returns only safe user columns', async () => {
        const token = jwt.sign({ userId: 5 }, SECRET, { algorithm: 'HS256' });
        pool.query.mockResolvedValue({
            rows: [{ id: 5, username: 'user', email: 'user@example.com', google_id: null }],
        });
        const req = { headers: { authorization: `Bearer ${token}` } };
        const res = mockRes();

        await protectedRoute(req, res);

        expect(pool.query.mock.calls[0][0]).not.toMatch(/SELECT \*/);
        expect(res.json.mock.calls[0][0].user).not.toHaveProperty('password');
    });
});
