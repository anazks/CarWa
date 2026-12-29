import { useEffect, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { BRAND } from "../../config/brand";

// Change this whenever the text below changes.
const LAST_UPDATED = "29 December 2026";

const DELETE_MAIL = `mailto:${BRAND.supportEmail}?subject=${encodeURIComponent("Delete my BookMyWash account")}`;

const link = "font-semibold text-brand-600 hover:text-brand-700 hover:underline";

const SECTIONS: { id: string; title: string; body: ReactNode }[] = [
  {
    id: "information-we-collect",
    title: "Information we collect",
    body: (
      <>
        <h3>If you book a wash</h3>
        <ul>
          <li><b>Account details:</b> your name, email, mobile number, city and password. We store the password only in scrambled (hashed) form.</li>
          <li><b>Google sign-in:</b> if you use it, Google gives us your name and email. We never see your Google password.</li>
          <li><b>Guest bookings:</b> your name, mobile number and, if you add it, your vehicle number.</li>
          <li><b>Booking details:</b> the wash center, services, vehicle type, date, time, price and booking status.</li>
          <li><b>Payment records:</b> the amount, payment status and a payment reference. Razorpay handles your card, UPI or bank details. We don't receive or store them.</li>
        </ul>
        <h3>If you run a wash center</h3>
        <ul>
          <li><b>Account details:</b> your name, email, mobile number, city and password (hashed).</li>
          <li><b>Shop details:</b> your shop's name, address, map location, phone number, photos, services, prices and hours. Customers can see these.</li>
          <li><b>Payout details:</b> bank account details, if you give them to us so we can pay you.</li>
        </ul>
      </>
    ),
  },
  {
    id: "permissions",
    title: "Location and camera",
    body: (
      <>
        <p>We ask before using either one, and you can turn them off at any time in your phone or browser settings.</p>
        <ul>
          <li><b>Location (customers):</b> used while you have the app or website open, to show wash centers near you. We don't save it to your account or track you in the background. You can search by city instead.</li>
          <li><b>Location (shop owners):</b> used when you tap "Use my location" to set your shop's place on the map.</li>
          <li><b>Camera (shop owners):</b> used to scan a customer's booking QR code. We don't save photos or video.</li>
        </ul>
      </>
    ),
  },
  {
    id: "how-we-use-it",
    title: "How we use your information",
    body: (
      <>
        <ul>
          <li>To create your account and sign you in.</li>
          <li>To make and manage bookings, and let the wash center identify yours.</li>
          <li>To take payments and pay wash centers.</li>
          <li>To answer your questions and send messages about your bookings or account.</li>
          <li>To prevent misuse, and to meet legal and tax duties.</li>
        </ul>
        <p>We don't sell your personal information or use it to show you ads.</p>
      </>
    ),
  },
  {
    id: "sharing",
    title: "Who we share it with",
    body: (
      <>
        <ul>
          <li><b>The wash center you book:</b> it sees your name, contact details, vehicle and booking, so it can serve you.</li>
          <li><b>Razorpay:</b> processes payments. We pass on your name, contact details and the amount.</li>
          <li><b>Google:</b> provides Google sign-in and the fonts on our website.</li>
          <li><b>OpenStreetMap:</b> provides maps and place search. It receives the city or address being searched, and your IP address when a map loads.</li>
          <li><b>Messaging providers:</b> deliver verification codes and booking messages by SMS, email or app notification.</li>
          <li><b>Hosting and storage providers:</b> keep our servers, database and shop photos running.</li>
          <li><b>Authorities:</b> only when the law requires it.</li>
        </ul>
        <p>These companies handle information under their own privacy policies. Some may process it outside India.</p>
      </>
    ),
  },
  {
    id: "on-your-device",
    title: "What we keep on your device",
    body: (
      <p>
        The website and apps store what they need to work, such as your sign-in and basic profile. The customer app also keeps guest bookings on your phone so you can open the QR code again. We don't use advertising cookies. Signing out removes your sign-in, and clearing the site's data or uninstalling the app removes the rest.
      </p>
    ),
  },
  {
    id: "retention",
    title: "How long we keep it",
    body: (
      <p>
        We keep your account information while your account is open. We keep booking and payment records for as long as we need them for accounts, tax, refunds and disputes. After that we delete them or remove the details that identify you.
      </p>
    ),
  },
  {
    id: "delete-account",
    title: "Delete your account or data",
    body: (
      <>
        <p>
          Email <a className={link} href={DELETE_MAIL}>{BRAND.supportEmail}</a> with the subject "Delete my BookMyWash account". This works for customers, guests and shop owners.
        </p>
        <ul>
          <li>Write from the email on your account, or include the mobile number you booked with. We may check that the request is really from you.</li>
          <li>We'll delete your account and personal details within 30 days.</li>
          <li>We may keep payment and tax records if the law requires it.</li>
        </ul>
      </>
    ),
  },
  {
    id: "your-rights",
    title: "Your choices and rights",
    body: (
      <p>
        You can ask us for a copy of your information, ask us to correct it, or withdraw your consent. Withdrawing consent may mean we can't offer some features. If you're unhappy with how we handle a request, you can also complain to the data protection authority in your country.
      </p>
    ),
  },
  {
    id: "security",
    title: "Security",
    body: (
      <p>
        We use encrypted connections and store passwords only in hashed form. No system is completely secure, so use a strong password and tell us if you think someone else has used your account.
      </p>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: <p>BookMyWash is for people aged 18 and over. If you think a child has given us personal information, contact us and we'll delete it.</p>,
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: <p>If we change this policy, we'll update this page and the date at the top. We'll tell you about important changes in the app, on the website or by email.</p>,
  },
  {
    id: "contact",
    title: "Contact us",
    body: (
      <p>
        For privacy questions, requests or complaints, email{" "}
        <a className={link} href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a>.
      </p>
    ),
  },
];

export default function PrivacyPolicy() {
  const { hash } = useLocation();

  useEffect(() => {
    const previous = document.title;
    document.title = `Privacy Policy · ${BRAND.name}`;
    return () => {
      document.title = previous;
    };
  }, []);

  // The page is drawn by React, so the browser can't jump to #delete-account itself.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-3xl font-extrabold sm:text-4xl">Privacy Policy</h1>
      <p className="mt-2 text-sm text-slate-500">Last updated: {LAST_UPDATED}</p>
      <p className="mt-6 leading-relaxed text-slate-600">
        This policy explains what information {BRAND.name} collects, why, and the choices you have. It covers our website, the {BRAND.name} app for customers and the {BRAND.name} Business app for wash centers.
      </p>

      <nav aria-label="On this page" className="mt-8 rounded-2xl border border-slate-200 bg-white p-5">
        <p className="text-sm font-bold text-slate-900">On this page</p>
        <ul className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          {SECTIONS.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className={link}>{s.title}</a>
            </li>
          ))}
        </ul>
      </nav>

      {SECTIONS.map((s) => (
        <section
          key={s.id}
          id={s.id}
          className="mt-10 scroll-mt-24 space-y-3 leading-relaxed text-slate-600 [&_b]:font-semibold [&_b]:text-slate-800 [&_h3]:pt-2 [&_h3]:font-bold [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5"
        >
          <h2 className="text-xl font-bold">{s.title}</h2>
          {s.body}
        </section>
      ))}
    </div>
  );
}
