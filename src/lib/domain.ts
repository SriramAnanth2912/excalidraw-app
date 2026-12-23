export const ALLOWED_DOMAIN = process.env.GOOGLE_ACCOUNT_ORGN;

export const isCompanyEmail = (email: string) => email.toLowerCase().endsWith(`@${ALLOWED_DOMAIN}`);
