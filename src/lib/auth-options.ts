import { PrismaAdapter } from "@next-auth/prisma-adapter";
import type { NextAuthOptions } from "next-auth";
import AzureADProvider from "next-auth/providers/azure-ad";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";

const hasAzure =
  Boolean(process.env.AZURE_AD_CLIENT_ID) &&
  Boolean(process.env.AZURE_AD_CLIENT_SECRET) &&
  Boolean(process.env.AZURE_AD_TENANT_ID);

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  pages: {
    signIn: "/login",
  },
  providers: [
    ...(hasAzure
      ? [
          AzureADProvider({
            clientId: process.env.AZURE_AD_CLIENT_ID!,
            clientSecret: process.env.AZURE_AD_CLIENT_SECRET!,
            tenantId: process.env.AZURE_AD_TENANT_ID!,
            authorization: { params: { scope: "openid profile email User.Read" } },
          }),
        ]
      : []),
    ...(process.env.NODE_ENV === "development"
      ? [
          CredentialsProvider({
            id: "dev-email",
            name: "Email (desenvolvimento)",
            credentials: {
              email: { label: "E-mail", type: "email", placeholder: "voce@empresa.com" },
            },
            async authorize(credentials) {
              const email = credentials?.email?.trim().toLowerCase();
              if (!email) return null;
              const user = await prisma.user.upsert({
                where: { email },
                create: { email, name: email.split("@")[0] ?? email },
                update: {},
              });
              const tenant = await prisma.tenant.findFirst({
                where: { slug: "demo" },
              });
              if (tenant) {
                await prisma.tenantMember.upsert({
                  where: {
                    tenantId_userId: { tenantId: tenant.id, userId: user.id },
                  },
                  update: {},
                  create: {
                    tenantId: tenant.id,
                    userId: user.id,
                    role: "EDITOR",
                  },
                });
              }
              return { id: user.id, email: user.email, name: user.name };
            },
          }),
        ]
      : []),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.userId = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.userId) {
        session.user.id = token.userId as string;
      }
      return session;
    },
  },
  events: {
    async createUser({ user }) {
      if (!user.email || !user.id) return;
      const tenant = await prisma.tenant.findFirst({
        where: { slug: "demo" },
      });
      if (!tenant) return;
      await prisma.tenantMember.upsert({
        where: {
          tenantId_userId: { tenantId: tenant.id, userId: user.id },
        },
        update: {},
        create: {
          tenantId: tenant.id,
          userId: user.id,
          role: "EDITOR",
        },
      });
    },
  },
};
