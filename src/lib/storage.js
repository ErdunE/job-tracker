/**
 * Chrome storage utilities for Job Tracker extension
 * Handles persistent storage of settings, authentication, and debug preferences
 */

/**
 * Default settings for the extension
 */
const DEFAULT_SETTINGS = {
  sheetUrl: '',
  spreadsheetId: '',
  sheetName: 'Sheet1',
  autoOpen: true,
  enabledSites: {
    linkedin: true,
    lever: true,
    greenhouse: true,
    workday: true,
    indeed: true
  }
};

/**
 * Gets current extension settings
 * @returns {Promise<Object>} Settings object
 */
export async function getSettings() {
  try {
    const result = await chrome.storage.local.get(['settings']);
    return { ...DEFAULT_SETTINGS, ...result.settings };
  } catch (error) {
    console.error('Failed to get settings:', error);
    return DEFAULT_SETTINGS;
  }
}

/**
 * Saves extension settings
 * @param {Object} settings - Settings to save
 * @param {string} [settings.sheetUrl] - Google Sheet URL
 * @param {string} [settings.spreadsheetId] - Extracted spreadsheet ID
 * @param {string} [settings.sheetName] - Sheet name (default: Sheet1)
 * @param {boolean} [settings.autoOpen] - Auto-open panel on job pages
 * @param {Object} [settings.enabledSites] - Site-specific enable/disable flags
 * @returns {Promise<void>}
 */
export async function saveSettings(settings) {
  try {
    await chrome.storage.local.set({ settings });
    console.log('Settings saved:', settings);
  } catch (error) {
    console.error('Failed to save settings:', error);
    throw error;
  }
}

/**
 * Gets authentication data
 * @returns {Promise<{accessToken: string, expiresAt: number} | null>}
 */
export async function getAuth() {
  try {
    const result = await chrome.storage.local.get(['auth']);
    return result.auth || null;
  } catch (error) {
    console.error('Failed to get auth data:', error);
    return null;
  }
}

/**
 * Saves authentication data
 * @param {Object} authData - Authentication data
 * @param {string} authData.accessToken - OAuth access token
 * @param {number} authData.expiresAt - Token expiration timestamp
 * @returns {Promise<void>}
 */
export async function saveAuth(authData) {
  try {
    await chrome.storage.local.set({ auth: authData });
    console.log('Auth data saved');
  } catch (error) {
    console.error('Failed to save auth data:', error);
    throw error;
  }
}

/**
 * Gets debug mode setting
 * @returns {Promise<boolean>} Debug mode enabled/disabled
 */
export async function getDebug() {
  try {
    const result = await chrome.storage.local.get(['debug']);
    return result.debug || false;
  } catch (error) {
    console.error('Failed to get debug setting:', error);
    return false;
  }
}

/**
 * Sets debug mode
 * @param {boolean} enabled - Enable/disable debug mode
 * @returns {Promise<void>}
 */
export async function setDebug(enabled) {
  try {
    await chrome.storage.local.set({ debug: enabled });
    console.log('Debug mode set to:', enabled);
  } catch (error) {
    console.error('Failed to set debug mode:', error);
    throw error;
  }
}

/**
 * Clears all stored data (for debugging/reset)
 * @returns {Promise<void>}
 */
export async function clearAllData() {
  try {
    await chrome.storage.local.clear();
    console.log('All data cleared');
  } catch (error) {
    console.error('Failed to clear data:', error);
    throw error;
  }
}

/**
 * Gets all stored data (for debugging)
 * @returns {Promise<Object>} All stored data
 */
export async function getAllData() {
  try {
    return await chrome.storage.local.get(null);
  } catch (error) {
    console.error('Failed to get all data:', error);
    return {};
  }
}
