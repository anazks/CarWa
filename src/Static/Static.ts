const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL || "http://localhost:3002/api/").trim();
const BaseURL = rawBaseUrl.endsWith("/") ? rawBaseUrl : `${rawBaseUrl}/`;

export default BaseURL;
