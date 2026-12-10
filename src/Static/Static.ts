const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL || "https://bookmyw.onrender.com/api/").trim();
const BaseURL = rawBaseUrl.endsWith("/") ? rawBaseUrl : `${rawBaseUrl}/`;

export default BaseURL;
