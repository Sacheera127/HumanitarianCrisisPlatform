/** The frontend is a pure client of the ASP.NET Core Web API in ../backend. */
export const API_BASE = (process.env.NEXT_PUBLIC_API_BASE ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000").replace(/\/$/, "");
export const API_MODE = true;
export const TOKEN_KEY = "hcm_token";
