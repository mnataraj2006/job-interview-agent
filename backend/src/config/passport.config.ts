import passport from 'passport';
import { Strategy as GoogleStrategy, Profile } from 'passport-google-oauth20';
import { config } from '../config/env.config';
import { logger } from '../utils/logger';

// ─── Google OAuth Strategy ─────────────────────────────────────────────────────
// We use Passport only for the OAuth redirect dance.
// After getting the Google profile, we issue our own JWTs.
// We do NOT use Passport sessions.
passport.use(
  new GoogleStrategy(
    {
      clientID: config.GOOGLE_CLIENT_ID,
      clientSecret: config.GOOGLE_CLIENT_SECRET,
      callbackURL: config.GOOGLE_CALLBACK_URL,
      scope: ['profile', 'email'],
    },
    async (_accessToken, _refreshToken, profile: Profile, done) => {
      try {
        // Extract the data we need from the Google profile
        const googleUser = {
          googleId: profile.id,
          email: profile.emails?.[0]?.value ?? '',
          name: profile.displayName ?? 'Unknown',
          profilePicture: profile.photos?.[0]?.value ?? null,
        };

        if (!googleUser.email) {
          return done(new Error('No email returned from Google'), undefined);
        }

        // Pass the normalized profile to the next handler (controller)
        return done(null, googleUser);
      } catch (error) {
        logger.error('Google OAuth strategy error:', error);
        return done(error as Error, undefined);
      }
    },
  ),
);

// ─── Serialization — Not needed (we use JWT, not sessions) ────────────────────
// These are required by Passport even when not using sessions
passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((user, done) => done(null, user as Express.User));

export default passport;
