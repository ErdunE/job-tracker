/**
 * Job Tracker Options Page JavaScript
 * Handles settings management, authentication, and Google Sheet configuration
 */

import { extractSpreadsheetId, isValidGoogleSheetsUrl } from '../lib/utils.js';
import { getSettings, saveSettings } from '../lib/storage.js';

/**
 * Options page state
 */
let currentSettings = null;
let isAuthenticated = false;

/**
 * Initialize options page
 */
document.addEventListener('DOMContentLoaded', initOptions);

/**
 * Initialize options page functionality
 */
async function initOptions() {
  console.log('Job Tracker options page initialized');
  
  try {
    // Load current settings
    await loadSettings();
    
    // Set up event listeners
    setupEventListeners();
    
    // Check authentication status
    await checkAuthStatus();
    
    // Validate current sheet URL if present
    if (currentSettings.sheetUrl) {
      validateSheetUrl();
    }
    
  } catch (error) {
    console.error('Options initialization failed:', error);
    showStatus('Failed to initialize options page', 'error');
  }
}

/**
 * Sets up all event listeners
 */
function setupEventListeners() {
  // Form submission
  const form = document.getElementById('settings-form');
  if (form) {
    form.addEventListener('submit', handleSaveSettings);
  }
  
  // Sheet URL validation
  const sheetUrlInput = document.getElementById('sheet-url');
  if (sheetUrlInput) {
    sheetUrlInput.addEventListener('input', validateSheetUrl);
    sheetUrlInput.addEventListener('blur', validateSheetUrl);
  }
  
  // Test connection button
  const testBtn = document.getElementById('test-connection');
  if (testBtn) {
    testBtn.addEventListener('click', handleTestConnection);
  }
  
  // Authentication button
  const authBtn = document.getElementById('auth-button');
  if (authBtn) {
    authBtn.addEventListener('click', handleAuth);
  }
  
  // Action buttons
  const resetBtn = document.getElementById('reset-settings');
  if (resetBtn) {
    resetBtn.addEventListener('click', handleResetSettings);
  }
  
  const exportBtn = document.getElementById('export-settings');
  if (exportBtn) {
    exportBtn.addEventListener('click', handleExportSettings);
  }
  
  const importBtn = document.getElementById('import-settings');
  if (importBtn) {
    importBtn.addEventListener('click', handleImportSettings);
  }
  
  const importFile = document.getElementById('import-file');
  if (importFile) {
    importFile.addEventListener('change', handleImportFile);
  }
  
  // Footer links
  const helpLink = document.getElementById('help-link');
  if (helpLink) {
    helpLink.addEventListener('click', (e) => {
      e.preventDefault();
      showHelp();
    });
  }
  
  const feedbackLink = document.getElementById('feedback-link');
  if (feedbackLink) {
    feedbackLink.addEventListener('click', (e) => {
      e.preventDefault();
      showFeedback();
    });
  }
  
  const privacyLink = document.getElementById('privacy-link');
  if (privacyLink) {
    privacyLink.addEventListener('click', (e) => {
      e.preventDefault();
      showPrivacy();
    });
  }
}

/**
 * Loads current settings and populates form
 */
async function loadSettings() {
  try {
    currentSettings = await getSettings();
    console.log('Loaded settings:', currentSettings);
    
    // Populate form fields
    populateForm(currentSettings);
    
  } catch (error) {
    console.error('Failed to load settings:', error);
    throw error;
  }
}

/**
 * Populates form with current settings
 * @param {Object} settings - Settings object
 */
function populateForm(settings) {
  // Sheet configuration
  const sheetUrlInput = document.getElementById('sheet-url');
  if (sheetUrlInput) {
    sheetUrlInput.value = settings.sheetUrl || '';
  }
  
  const sheetNameInput = document.getElementById('sheet-name');
  if (sheetNameInput) {
    sheetNameInput.value = settings.sheetName || 'Sheet1';
  }
  
  // Panel behavior
  const autoOpenCheckbox = document.getElementById('auto-open');
  if (autoOpenCheckbox) {
    autoOpenCheckbox.checked = settings.autoOpen !== false;
  }
  
  // Site settings
  const siteCheckboxes = {
    'site-linkedin': settings.enabledSites?.linkedin !== false,
    'site-lever': settings.enabledSites?.lever !== false,
    'site-greenhouse': settings.enabledSites?.greenhouse !== false,
    'site-workday': settings.enabledSites?.workday !== false,
    'site-indeed': settings.enabledSites?.indeed !== false
  };
  
  Object.entries(siteCheckboxes).forEach(([id, checked]) => {
    const checkbox = document.getElementById(id);
    if (checkbox) {
      checkbox.checked = checked;
    }
  });
}

/**
 * Validates Google Sheet URL and extracts spreadsheet ID
 */
function validateSheetUrl() {
  const sheetUrlInput = document.getElementById('sheet-url');
  const statusDiv = document.getElementById('connection-status');
  
  if (!sheetUrlInput || !statusDiv) return;
  
  const url = sheetUrlInput.value.trim();
  
  if (!url) {
    clearStatus();
    return;
  }
  
  if (!isValidGoogleSheetsUrl(url)) {
    showStatus('Please enter a valid Google Sheets URL', 'error');
    return;
  }
  
  const spreadsheetId = extractSpreadsheetId(url);
  if (!spreadsheetId) {
    showStatus('Could not extract spreadsheet ID from URL', 'error');
    return;
  }
  
  showStatus('Valid Google Sheets URL detected', 'success');
  
  // Update settings with extracted ID
  if (currentSettings) {
    currentSettings.spreadsheetId = spreadsheetId;
  }
}

/**
 * Handles test connection button click
 */
async function handleTestConnection() {
  const testBtn = document.getElementById('test-connection');
  const statusDiv = document.getElementById('connection-status');
  
  if (!testBtn || !statusDiv) return;
  
  const sheetUrl = document.getElementById('sheet-url').value.trim();
  const sheetName = document.getElementById('sheet-name').value.trim() || 'Sheet1';
  
  if (!sheetUrl) {
    showStatus('Please enter a Google Sheet URL first', 'error');
    return;
  }
  
  const spreadsheetId = extractSpreadsheetId(sheetUrl);
  if (!spreadsheetId) {
    showStatus('Invalid Google Sheet URL', 'error');
    return;
  }
  
  try {
    testBtn.disabled = true;
    testBtn.textContent = 'Testing...';
    showStatus('Testing connection...', 'info');
    
    const response = await chrome.runtime.sendMessage({
      type: 'PING_SHEET',
      data: { spreadsheetId, sheetName }
    });
    
    if (response.success) {
      showStatus('✅ Connection successful! Sheet is accessible.', 'success');
    } else {
      showStatus(`❌ Connection failed: ${response.error}`, 'error');
    }
    
  } catch (error) {
    console.error('Test connection failed:', error);
    showStatus(`❌ Connection failed: ${error.message}`, 'error');
  } finally {
    testBtn.disabled = false;
    testBtn.textContent = '🔗 Test Connection';
  }
}

/**
 * Handles save settings form submission
 */
async function handleSaveSettings(event) {
  event.preventDefault();
  
  try {
    const formData = getFormData();
    
    // Validate required fields
    if (!formData.sheetUrl) {
      showStatus('Please enter a Google Sheet URL', 'error');
      return;
    }
    
    // Save settings
    await saveSettings(formData);
    currentSettings = formData;
    
    showStatus('✅ Settings saved successfully!', 'success');
    
    // Auto-test connection if URL changed
    if (formData.sheetUrl !== currentSettings.sheetUrl) {
      setTimeout(() => {
        handleTestConnection();
      }, 1000);
    }
    
  } catch (error) {
    console.error('Save settings failed:', error);
    showStatus(`❌ Failed to save settings: ${error.message}`, 'error');
  }
}

/**
 * Gets form data from all inputs
 * @returns {Object} Form data object
 */
function getFormData() {
  const sheetUrl = document.getElementById('sheet-url').value.trim();
  const spreadsheetId = extractSpreadsheetId(sheetUrl);
  
  return {
    sheetUrl,
    spreadsheetId,
    sheetName: document.getElementById('sheet-name').value.trim() || 'Sheet1',
    autoOpen: document.getElementById('auto-open').checked,
    enabledSites: {
      linkedin: document.getElementById('site-linkedin').checked,
      lever: document.getElementById('site-lever').checked,
      greenhouse: document.getElementById('site-greenhouse').checked,
      workday: document.getElementById('site-workday').checked,
      indeed: document.getElementById('site-indeed').checked
    }
  };
}

/**
 * Handles authentication button click
 */
async function handleAuth() {
  const authBtn = document.getElementById('auth-button');
  const statusDiv = document.getElementById('auth-status');
  
  if (!authBtn || !statusDiv) return;
  
  try {
    if (isAuthenticated) {
      // Sign out
      authBtn.disabled = true;
      authBtn.textContent = 'Signing out...';
      
      const response = await chrome.runtime.sendMessage({
        type: 'AUTH_SIGN_OUT'
      });
      
      if (response.success) {
        isAuthenticated = false;
        updateAuthUI();
        showStatus('Successfully signed out', 'success');
      } else {
        showStatus(`Sign out failed: ${response.error}`, 'error');
      }
    } else {
      // Sign in
      authBtn.disabled = true;
      authBtn.textContent = 'Signing in...';
      
      const response = await chrome.runtime.sendMessage({
        type: 'AUTH_SIGN_IN'
      });
      
      if (response.success) {
        isAuthenticated = true;
        updateAuthUI();
        showStatus('Successfully signed in!', 'success');
      } else {
        showStatus(`Sign in failed: ${response.error}`, 'error');
      }
    }
    
  } catch (error) {
    console.error('Auth action failed:', error);
    showStatus(`Authentication failed: ${error.message}`, 'error');
  } finally {
    authBtn.disabled = false;
    updateAuthUI();
  }
}

/**
 * Checks authentication status
 */
async function checkAuthStatus() {
  try {
    const response = await chrome.runtime.sendMessage({
      type: 'AUTH_STATUS'
    });
    
    if (response.success) {
      isAuthenticated = response.data.isSignedIn;
      updateAuthUI();
    }
    
  } catch (error) {
    console.error('Failed to check auth status:', error);
    isAuthenticated = false;
    updateAuthUI();
  }
}

/**
 * Updates authentication UI elements
 */
function updateAuthUI() {
  const authBtn = document.getElementById('auth-button');
  const statusDiv = document.getElementById('auth-status');
  
  if (authBtn) {
    if (isAuthenticated) {
      authBtn.textContent = '🔓 Sign Out';
      authBtn.className = 'auth-btn signed-in';
      authBtn.title = 'Sign out of Google';
    } else {
      authBtn.textContent = '🔐 Sign In';
      authBtn.className = 'auth-btn';
      authBtn.title = 'Sign in to Google';
    }
  }
  
  if (statusDiv) {
    if (isAuthenticated) {
      statusDiv.textContent = '✅ Signed in to Google';
      statusDiv.className = 'status-message success';
    } else {
      statusDiv.textContent = '❌ Not signed in to Google';
      statusDiv.className = 'status-message error';
    }
  }
}

/**
 * Handles reset settings button click
 */
async function handleResetSettings() {
  if (!confirm('Are you sure you want to reset all settings to defaults?')) {
    return;
  }
  
  try {
    const defaultSettings = {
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
    
    await saveSettings(defaultSettings);
    currentSettings = defaultSettings;
    populateForm(defaultSettings);
    
    showStatus('Settings reset to defaults', 'success');
    
  } catch (error) {
    console.error('Reset settings failed:', error);
    showStatus(`Failed to reset settings: ${error.message}`, 'error');
  }
}

/**
 * Handles export settings button click
 */
function handleExportSettings() {
  try {
    const settings = currentSettings || {};
    const dataStr = JSON.stringify(settings, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = 'job-tracker-settings.json';
    link.click();
    
    showStatus('Settings exported successfully', 'success');
    
  } catch (error) {
    console.error('Export settings failed:', error);
    showStatus(`Failed to export settings: ${error.message}`, 'error');
  }
}

/**
 * Handles import settings button click
 */
function handleImportSettings() {
  const importFile = document.getElementById('import-file');
  if (importFile) {
    importFile.click();
  }
}

/**
 * Handles import file selection
 */
async function handleImportFile(event) {
  const file = event.target.files[0];
  if (!file) return;
  
  try {
    const text = await file.text();
    const settings = JSON.parse(text);
    
    // Validate settings structure
    if (!settings || typeof settings !== 'object') {
      throw new Error('Invalid settings file format');
    }
    
    await saveSettings(settings);
    currentSettings = settings;
    populateForm(settings);
    
    showStatus('Settings imported successfully', 'success');
    
  } catch (error) {
    console.error('Import settings failed:', error);
    showStatus(`Failed to import settings: ${error.message}`, 'error');
  } finally {
    // Reset file input
    event.target.value = '';
  }
}

/**
 * Shows status message
 * @param {string} message - Status message
 * @param {string} type - Message type (success, error, info)
 */
function showStatus(message, type = 'info') {
  const statusDiv = document.getElementById('connection-status');
  if (statusDiv) {
    statusDiv.textContent = message;
    statusDiv.className = `status-message ${type}`;
  }
}

/**
 * Clears status message
 */
function clearStatus() {
  const statusDiv = document.getElementById('connection-status');
  if (statusDiv) {
    statusDiv.textContent = '';
    statusDiv.className = 'status-message';
  }
}

/**
 * Shows help information
 */
function showHelp() {
  alert(`Job Tracker Help

1. Google Sheet Setup:
   - Create a new Google Sheet
   - Add headers: # | Company Name | Location | Job Title | Job ID | Job Link | Application Date
   - In cell A2, add: =ARRAYFORMULA(IF(ROW(A2:A)=2,"#",ROW(A2:A)-1))
   - Copy the sheet URL and paste it in the settings

2. Authentication:
   - Click "Sign In" to authenticate with Google
   - This allows the extension to write to your sheet

3. Usage:
   - Visit job posting pages on supported sites
   - The panel will automatically appear
   - Fill in any missing information and click Save

Supported Sites: LinkedIn, Lever, Greenhouse, Workday, Indeed`);
}

/**
 * Shows feedback information
 */
function showFeedback() {
  alert(`Job Tracker Feedback

We'd love to hear from you!

- Report bugs or issues
- Suggest new features
- Share your experience

Please contact us through the Chrome Web Store or GitHub repository.`);
}

/**
 * Shows privacy information
 */
function showPrivacy() {
  alert(`Job Tracker Privacy

Your data is safe and private:

- All data is stored locally in your browser
- Google authentication is handled securely by Google
- Job data is only sent to your own Google Sheets
- No data is collected or transmitted to third parties
- You can sign out and clear data at any time`);
}

console.log('Job Tracker options script loaded');
