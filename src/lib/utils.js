/**
 * Utility functions for Job Tracker extension
 * URL parsing, date formatting, and assertion helpers
 */

/**
 * Extracts Google Sheets spreadsheet ID from a Google Sheets URL
 * @param {string} url - Google Sheets URL
 * @returns {string|null} Spreadsheet ID or null if not found
 */
export function extractSpreadsheetId(url) {
  try {
    if (!url || typeof url !== 'string') {
      return null;
    }
    
    // Handle various Google Sheets URL formats
    const patterns = [
      /\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/,  // Standard format
      /\/d\/([a-zA-Z0-9-_]+)/,                // Short format
      /id=([a-zA-Z0-9-_]+)/                   // Query parameter format
    ];
    
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match && match[1]) {
        return match[1];
      }
    }
    
    return null;
  } catch (error) {
    console.error('Failed to extract spreadsheet ID:', error);
    return null;
  }
}

/**
 * Gets today's date in ISO format (YYYY-MM-DD)
 * @returns {string} Today's date in ISO format
 */
export function todayISO() {
  return new Date().toISOString().split('T')[0];
}

/**
 * Formats a date object to ISO format (YYYY-MM-DD)
 * @param {Date} date - Date object to format
 * @returns {string} Formatted date string
 */
export function formatDateISO(date) {
  if (!(date instanceof Date)) {
    throw new Error('Invalid date object');
  }
  return date.toISOString().split('T')[0];
}

/**
 * Parses a date string in various formats to ISO format
 * @param {string} dateString - Date string to parse
 * @returns {string} ISO formatted date string
 */
export function parseDateISO(dateString) {
  if (!dateString || typeof dateString !== 'string') {
    return todayISO();
  }
  
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      return todayISO();
    }
    return formatDateISO(date);
  } catch (error) {
    console.error('Failed to parse date:', error);
    return todayISO();
  }
}

/**
 * Assertion helper that throws an error if condition is false
 * @param {boolean} condition - Condition to check
 * @param {string} message - Error message to throw
 * @throws {Error} If condition is false
 */
export function assert(condition, message) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

/**
 * Safely extracts text content from a DOM element
 * @param {Element|null} element - DOM element to extract text from
 * @param {string} [fallback=''] - Fallback value if element is null or empty
 * @returns {string} Extracted text content or fallback
 */
export function safeTextContent(element, fallback = '') {
  if (!element) return fallback;
  
  try {
    const text = element.textContent?.trim();
    return text || fallback;
  } catch (error) {
    console.error('Failed to extract text content:', error);
    return fallback;
  }
}

/**
 * Safely extracts attribute value from a DOM element
 * @param {Element|null} element - DOM element to extract attribute from
 * @param {string} attribute - Attribute name to extract
 * @param {string} [fallback=''] - Fallback value if attribute not found
 * @returns {string} Attribute value or fallback
 */
export function safeGetAttribute(element, attribute, fallback = '') {
  if (!element) return fallback;
  
  try {
    const value = element.getAttribute(attribute);
    return value || fallback;
  } catch (error) {
    console.error(`Failed to get attribute ${attribute}:`, error);
    return fallback;
  }
}

/**
 * Debounce function to limit function calls
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} Debounced function
 */
export function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/**
 * Logs a message if debug mode is enabled
 * @param {string} message - Message to log
 * @param {...any} args - Additional arguments to log
 */
export function debugLog(message, ...args) {
  // This will be enhanced when we integrate with storage
  console.log(`[JobTracker Debug] ${message}`, ...args);
}

/**
 * Validates if a URL is a Google Sheets URL
 * @param {string} url - URL to validate
 * @returns {boolean} True if valid Google Sheets URL
 */
export function isValidGoogleSheetsUrl(url) {
  if (!url || typeof url !== 'string') {
    return false;
  }
  
  const googleSheetsPatterns = [
    /^https:\/\/docs\.google\.com\/spreadsheets\/d\/[a-zA-Z0-9-_]+/,
    /^https:\/\/docs\.google\.com\/spreadsheets\/d\/[a-zA-Z0-9-_]+\/edit/,
    /^https:\/\/docs\.google\.com\/spreadsheets\/d\/[a-zA-Z0-9-_]+\/edit#gid=\d+/
  ];
  
  return googleSheetsPatterns.some(pattern => pattern.test(url));
}
