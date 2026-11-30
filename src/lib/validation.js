// Client-side validation utilities matching server requirements

export const COMMON_BLOCKED_PASSWORDS = new Set([
  'password',
  'password123',
  '12345678',
  'qwerty123',
  'admin123',
  'strawhat123',
  'onepiece123',
  'welcome123',
  'letmein123',
  'monkeydluffy'
]);

/**
 * Validate email format with standard email regex and max 254 length check
 */
export const validateClientEmail = (email) => {
  if (!email || typeof email !== 'string') {
    return { valid: false, message: 'Email is required' };
  }
  const clean = email.trim();
  if (clean.length === 0) {
    return { valid: false, message: 'Email cannot be empty' };
  }
  if (clean.length > 254) {
    return { valid: false, message: 'Email cannot exceed 254 characters' };
  }
  // Standard RFC-compliant email pattern
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  if (!emailRegex.test(clean)) {
    return { valid: false, message: 'Please enter a valid email address (e.g. luffy@goingmerry.sea)' };
  }
  return { valid: true, cleanEmail: clean.toLowerCase() };
};

/**
 * Evaluate password against all rules for signup and change-password
 */
export const evaluatePassword = (password) => {
  const pwd = typeof password === 'string' ? password : '';

  const rules = {
    length: pwd.length >= 8 && pwd.length <= 64,
    hasUpper: /[A-Z]/.test(pwd),
    hasLower: /[a-z]/.test(pwd),
    hasNumber: /[0-9]/.test(pwd),
    hasSpecial: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(pwd),
    noSpaces: pwd.length > 0 && !/\s/.test(pwd),
    notBlocked: !COMMON_BLOCKED_PASSWORDS.has(pwd.toLowerCase()),
  };

  // Score from 0 to 5 based on key requirements
  const scoreParts = [
    rules.length,
    rules.hasUpper,
    rules.hasLower,
    rules.hasNumber,
    rules.hasSpecial,
  ];
  const score = scoreParts.filter(Boolean).length;

  let strengthLabel = 'Very Weak';
  let strengthColor = '#E63946'; // red
  if (score <= 2) {
    strengthLabel = 'Weak';
    strengthColor = '#E63946';
  } else if (score === 3 || score === 4) {
    strengthLabel = 'Moderate';
    strengthColor = '#E5A93C'; // amber
  } else if (score === 5 && rules.noSpaces && rules.notBlocked) {
    strengthLabel = 'Strong';
    strengthColor = '#2EC4B6'; // teal / vibrant green
  }

  const isValid =
    rules.length &&
    rules.hasUpper &&
    rules.hasLower &&
    rules.hasNumber &&
    rules.hasSpecial &&
    rules.noSpaces &&
    rules.notBlocked;

  let errorMessage = '';
  if (!rules.length) {
    errorMessage = 'Password must be between 8 and 64 characters';
  } else if (!rules.noSpaces) {
    errorMessage = 'Password cannot contain spaces';
  } else if (!rules.hasUpper) {
    errorMessage = 'Password must contain at least one uppercase letter (A-Z)';
  } else if (!rules.hasLower) {
    errorMessage = 'Password must contain at least one lowercase letter (a-z)';
  } else if (!rules.hasNumber) {
    errorMessage = 'Password must contain at least one number (0-9)';
  } else if (!rules.hasSpecial) {
    errorMessage = 'Password must contain at least one special character (!@#$%...)';
  } else if (!rules.notBlocked) {
    errorMessage = 'This password is too common and easily guessed';
  }

  return {
    rules,
    score,
    strengthLabel,
    strengthColor,
    isValid,
    errorMessage,
  };
};
