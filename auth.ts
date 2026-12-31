import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import { User } from "@/models/User";
import { consumeRateLimit, requestAddress } from "@/lib/rate-limit";
import { guestSchema, loginSchema } from "@/lib/validation/auth";

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET,
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 30 },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      id: "credentials",
      name: "Email and password",
      credentials: { email: { label: "Email", type: "email" }, password: { label: "Password", type: "password" } },
      async authorize(raw, request) {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;
        await connectToDatabase();
        const address = requestAddress(request.headers);
        const [emailAllowed, addressAllowed] = await Promise.all([
          consumeRateLimit("login-email", parsed.data.email, 8, 15 * 60_000),
          address === "unknown" ? Promise.resolve(true) : consumeRateLimit("login-address", address, 40, 15 * 60_000),
        ]);
        if (!emailAllowed || !addressAllowed) return null;
        const user = await User.findOne({ email: parsed.data.email }).select("+passwordHash");
        if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) return null;
        return { id: user.id, name: user.name, email: user.email, isGuest: false };
      },
    }),
    Credentials({
      id: "guest",
      name: "Guest",
      credentials: { name: { label: "Your name", type: "text" } },
      async authorize(raw) {
        const parsed = guestSchema.safeParse(raw);
        if (!parsed.success) return null;
        return { id: `guest_${crypto.randomUUID()}`, name: parsed.data.name, email: null, isGuest: true };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) token.isGuest = Boolean((user as { isGuest?: boolean }).isGuest);
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.isGuest = Boolean(token.isGuest);
      }
      return session;
    },
  },
});
