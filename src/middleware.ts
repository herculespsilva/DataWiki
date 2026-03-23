export { default } from "next-auth/middleware";

export const config = {
  matcher: ["/t/:path*", "/api/tenants/:path*"],
};
