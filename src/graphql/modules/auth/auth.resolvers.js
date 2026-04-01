import { loginWithPassword } from '#src/graphql/modules/auth/auth.service.js';

const authResolvers = {
  Mutation: {
    login: async (_, { email, password }, { req, res }) => {
      const { accessToken, refreshToken, user } = await loginWithPassword({
        email,
        password,
        ipAddress: req?.ip,
      });

      // 4. Set HttpOnly, Secure cookie
      if (res) {
        res.cookie('refreshToken', refreshToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'strict',
          maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
        });
      } else {
        console.warn('Response object not found in context. Cookie not set.');
      }

      return {
        accessToken,
        user,
      };
    },
  },
};

export default authResolvers;
