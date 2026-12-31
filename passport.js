const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const pool = require('./config/db'); // Database configuration

const USER_COLUMNS = 'id, username, email, google_id';

passport.use(new GoogleStrategy({
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: process.env.GOOGLE_CALLBACK_URL,
        state: true
    },
    async (accessToken, refreshToken, profile, done) => {
        try {
            const email = profile.emails && profile.emails[0] && profile.emails[0].value;
            if (!email) {
                return done(null, false);
            }

            // Check if user exists
            const existingUser = await pool.query(
                `SELECT ${USER_COLUMNS} FROM users WHERE google_id = $1`,
                [profile.id]
            );

            if (existingUser.rows.length > 0) {
                return done(null, existingUser.rows[0]);
            }

            // Create a new user in the database
            const newUser = await pool.query(
                `INSERT INTO users (username, email, google_id) VALUES ($1, $2, $3) RETURNING ${USER_COLUMNS}`,
                [profile.displayName, email, profile.id]
            );
            return done(null, newUser.rows[0]);
        } catch (err) {
            return done(err, null);
        }
    }
));

// Serialize user into session
passport.serializeUser((user, done) => {
    done(null, user.id);
});

// Deserialize user from session
passport.deserializeUser(async (id, done) => {
    try {
        const user = await pool.query(`SELECT ${USER_COLUMNS} FROM users WHERE id = $1`, [id]);
        done(null, user.rows[0] || null);
    } catch (err) {
        done(err, null);
    }
});

module.exports = passport;
