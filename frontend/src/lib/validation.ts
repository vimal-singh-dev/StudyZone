const EMAIL_REGEX = /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const PHONE_REGEX = /^(\+91[-\s]?)?[6-9]\d{9}$|^\+[1-9]\d{7,14}$/;
const GMAIL_TYPOS = new Set([
  "gamil.com",
  "gmial.com",
  "gmal.com",
  "gmaill.com",
  "gmail.con",
  "gmail.co",
  "gnail.com",
]);

export function validateEmail(email: string, required = true): string | null {
  const trimmed = email.trim().toLowerCase();
  if (!trimmed) {
    return required ? "Email address is required." : null;
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return "Enter a valid email address (e.g. name@gmail.com).";
  }
  const domain = trimmed.split("@")[1];
  if (GMAIL_TYPOS.has(domain)) {
    return `Invalid Gmail domain "@${domain}". Did you mean "@gmail.com"?`;
  }
  return null;
}

export function validatePhone(phone: string, required = true): string | null {
  const trimmed = phone.trim();
  if (!trimmed) {
    return required ? "Mobile number is required." : null;
  }
  if (!PHONE_REGEX.test(trimmed)) {
    return "Enter a valid 10-digit mobile number (e.g. 9876543210) or +E.164 number.";
  }
  return null;
}
