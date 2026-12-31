jest.mock('../config/db', () => ({
    query: jest.fn(),
}));

const pool = require('../config/db');
const { submitAnswer } = require('../controllers/wordController');

const mockRes = () => {
    const res = {};
    res.status = jest.fn(() => res);
    res.json = jest.fn(() => res);
    res.send = jest.fn(() => res);
    return res;
};

describe('submitAnswer input validation', () => {
    beforeEach(() => {
        pool.query.mockReset();
    });

    test('rejects non-numeric question/answer ids without querying the database', async () => {
        const req = {
            user: { userId: 1 },
            body: {
                word_id: 2,
                questions_answers: { '3; DROP TABLE users;--': 4 },
            },
        };
        const res = mockRes();

        await submitAnswer(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(pool.query).not.toHaveBeenCalled();
    });

    test('rejects arrays as questions_answers', async () => {
        const req = {
            user: { userId: 1 },
            body: { word_id: 2, questions_answers: [1, 2] },
        };
        const res = mockRes();

        await submitAnswer(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(pool.query).not.toHaveBeenCalled();
    });

    test('inserts valid answers using parameterized values', async () => {
        pool.query.mockResolvedValue({ rows: [] });
        const req = {
            user: { userId: 1 },
            body: { word_id: '2', questions_answers: { 3: 4, 5: 6 } },
        };
        const res = mockRes();

        await submitAnswer(req, res);

        expect(pool.query).toHaveBeenCalledTimes(1);
        const [sql, values] = pool.query.mock.calls[0];
        expect(sql).toBe(
            'INSERT INTO user_answers (user_id, word_id, lang_id, question_id, answer_id) VALUES ($1, $2,$3, $4, $5),($1, $2,$3, $6, $7)'
        );
        expect(values).toEqual([1, 2, 1, 3, 4, 5, 6]);
        expect(res.status).toHaveBeenCalledWith(201);
    });

    test('does not leak database error details', async () => {
        const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
        pool.query.mockRejectedValue(new Error('relation "secret_table" does not exist'));
        const req = {
            user: { userId: 1 },
            body: { word_id: 2, questions_answers: { 3: 4 } },
        };
        const res = mockRes();

        await submitAnswer(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ error: 'Internal server error' });
        consoleError.mockRestore();
    });
});
