// Google Identity Services (GIS) for the web app.
//
// The backend (POST /auth/user/google-sigin) only accepts ID tokens issued to
// this *Web* OAuth client, the same one the mobile app uses. Every origin the
// site runs on must be listed under "Authorized JavaScript origins" for it in
// Google Cloud Console.
export const GOOGLE_WEB_CLIENT_ID = (
  import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID ||
  "170319887332-l5sljruk9i6f1c0jogr1sri2lm54t9n1.apps.googleusercontent.com"
).trim();

const GIS_SRC = "https://accounts.google.com/gsi/client";

type ButtonOptions = {
  type?: "standard" | "icon";
  theme?: "outline" | "filled_blue" | "filled_black";
  size?: "small" | "medium" | "large";
  text?: "signin_with" | "signup_with" | "continue_with" | "signin";
  shape?: "rectangular" | "pill" | "circle" | "square";
  logo_alignment?: "left" | "center";
  width?: number;
};

type GoogleIdApi = {
  initialize: (config: { client_id: string; callback: (res: { credential?: string }) => void }) => void;
  renderButton: (parent: HTMLElement, options: ButtonOptions) => void;
};

declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleIdApi } };
  }
}

type CredentialHandler = (idToken: string | undefined) => void;

// GIS must be initialized once per page load, so its single callback forwards
// to whichever button is currently mounted.
let activeHandler: CredentialHandler | null = null;
let apiPromise: Promise<GoogleIdApi> | null = null;

export function setGoogleCredentialHandler(handler: CredentialHandler | null) {
  activeHandler = handler;
}

export function loadGoogleId(): Promise<GoogleIdApi> {
  apiPromise ??= new Promise<GoogleIdApi>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      script.remove();
      apiPromise = null; // allow a retry on the next mount
      reject(new Error("Could not load Google sign-in."));
    };
    script.src = GIS_SRC;
    script.async = true;
    script.onerror = fail;
    script.onload = () => {
      const api = window.google?.accounts?.id;
      if (!api) return fail();
      api.initialize({
        client_id: GOOGLE_WEB_CLIENT_ID,
        callback: (res) => activeHandler?.(res.credential),
      });
      resolve(api);
    };
    document.head.appendChild(script);
  });
  return apiPromise;
}
