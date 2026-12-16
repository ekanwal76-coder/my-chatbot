const h = (key, value) => ({ key, value });
export default { poweredByHeader: false, outputFileTracingIncludes: { "/chat": ["./chat.html"] }, async headers() { return [{ source: "/:path*", headers: [
  h("Content-Security-Policy", "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'"),
  h("Referrer-Policy", "no-referrer"), h("X-Content-Type-Options", "nosniff"),
  h("Strict-Transport-Security", "max-age=31536000")] }]; } };
