// API base URL — must be set via VITE_API_URL environment variable in production
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

// Warn in production if API URL is still HTTP (causes mixed content)
if (import.meta.env.PROD && API_URL.startsWith("http://")) {
    console.warn(
        "[ApnaGit] WARNING: VITE_API_URL is using HTTP in a production environment. " +
        "This causes mixed content errors. Please set VITE_API_URL to an HTTPS URL in your Vercel environment variables."
    );
}

export default API_URL;
