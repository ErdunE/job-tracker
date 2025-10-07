/**
 * Job Tracker Injected Panel JavaScript
 * Handles panel interactions and form validation
 */

/**
 * Panel state and configuration
 */
let isAuthenticated = false;
let isSaving = false;

/**
 * Initialize panel functionality
 */
document.addEventListener('DOMContentLoaded', initPanel);

/**
 * Initialize panel when DOM is ready
 */
function initPanel() {
  console.log('Job Tracker panel initialized');
  
  // Set up event listeners
  setupEventListeners();
  
  // Check authentication status
  checkAuthStatus();
  
  // Set default application date
  setDefaultApplicationDate();
  
  // Validate form
  validateForm();
}

/**
 * Sets up all event listeners for the panel
 */
function setupEventListeners() {
  // Close button
  const closeBtn = document.getElementById('job-tracker-close');
  if (closeBtn) {
    closeBtn.addEventListener('click', handleClose);
  }
  
  // Save button
  const saveBtn = document.getElementById('job-tracker-save');
  if (saveBtn) {
    saveBtn.addEventListener('click', handleSave);
  }
  
  // Cancel button
  const cancelBtn = document.getElementById('job-tracker-cancel');
  if (cancelBtn) {
    cancelBtn.addEventListener('click', handleCancel);
  }
  
  // Settings button
  const settingsBtn = document.getElementById('job-tracker-settings');
  if (settingsBtn) {
    settingsBtn.addEventListener('click', handleSettings);
  }
  
  // Auth button
  const authBtn = document.getElementById('job-tracker-auth');
  if (authBtn) {
    authBtn.addEventListener('click', handleAuth);
  }
  
  // Form validation on input change
  const form = document.getElementById('job-tracker-form');
  if (form) {
    const inputs = form.querySelectorAll('input');
    inputs.forEach(input => {
      input.addEventListener('input', validateForm);
      input.addEventListener('blur', validateForm);
    });
  }
  
  // Keyboard shortcuts
  document.addEventListener('keydown', handleKeyboardShortcuts);
}

/**
 * Handles keyboard shortcuts
 * @param {KeyboardEvent} event - Keyboard event
 */
function handleKeyboardShortcuts(event) {
  // Escape key to close panel
  if (event.key === 'Escape') {
    handleClose();
  }
  
  // Ctrl/Cmd + S to save
  if ((event.ctrlKey || event.metaKey) && event.key === 's') {
    event.preventDefault();
    if (!isSaving) {
      handleSave();
    }
  }
}

/**
 * Checks authentication status and updates UI
 */
async function checkAuthStatus() {
  try {
    const response = await chrome.runtime.sendMessage({
      type: 'AUTH_STATUS'
    });
    
    if (response.success) {
      isAuthenticated = response.data.isSignedIn;
      updateAuthButton();
      updateSaveButton();
    }
  } catch (error) {
    console.error('Failed to check auth status:', error);
    isAuthenticated = false;
    updateAuthButton();
    updateSaveButton();
  }
}

/**
 * Updates authentication button text and state
 */
function updateAuthButton() {
  const authBtn = document.getElementById('job-tracker-auth');
  if (authBtn) {
    if (isAuthenticated) {
      authBtn.textContent = '🔓 Sign Out';
      authBtn.title = 'Sign out of Google';
    } else {
      authBtn.textContent = '🔐 Sign In';
      authBtn.title = 'Sign in to Google to save jobs';
    }
  }
}

/**
 * Updates save button state based on authentication
 */
function updateSaveButton() {
  const saveBtn = document.getElementById('job-tracker-save');
  if (saveBtn) {
    if (!isAuthenticated) {
      saveBtn.disabled = true;
      saveBtn.title = 'Please sign in to Google to save jobs';
    } else {
      saveBtn.disabled = false;
      saveBtn.title = 'Save job to Google Sheet';
    }
  }
}

/**
 * Sets default application date to today
 */
function setDefaultApplicationDate() {
  const dateInput = document.getElementById('job-tracker-application-date');
  if (dateInput && !dateInput.value) {
    const today = new Date().toISOString().split('T')[0];
    dateInput.value = today;
  }
}

/**
 * Validates form and updates UI accordingly
 */
function validateForm() {
  const requiredFields = ['job-tracker-company-name', 'job-tracker-job-title'];
  const allValid = requiredFields.every(fieldId => {
    const field = document.getElementById(fieldId);
    return field && field.value.trim() !== '';
  });
  
  const saveBtn = document.getElementById('job-tracker-save');
  if (saveBtn) {
    saveBtn.disabled = !allValid || !isAuthenticated || isSaving;
  }
  
  updateStatusText(allValid ? 'Ready to save' : 'Please fill required fields');
}

/**
 * Updates status text in the panel
 * @param {string} text - Status text to display
 * @param {string} type - Status type (success, error, default)
 */
function updateStatusText(text, type = 'default') {
  const statusText = document.getElementById('job-tracker-status-text');
  if (statusText) {
    statusText.textContent = text;
    
    // Update panel class for styling
    const panel = document.querySelector('.job-tracker-panel');
    if (panel) {
      panel.className = `job-tracker-panel ${type}`;
    }
  }
}

/**
 * Handles close button click
 */
function handleClose() {
  // Send message to content script to hide panel
  window.postMessage({ type: 'JOB_TRACKER_CLOSE' }, '*');
}

/**
 * Handles cancel button click
 */
function handleCancel() {
  handleClose();
}

/**
 * Handles save button click
 */
async function handleSave() {
  if (isSaving) return;
  
  try {
    isSaving = true;
    updateStatusText('Saving to Google Sheet...', 'loading');
    
    const formData = getFormData();
    
    // Validate required fields
    if (!formData.companyName || !formData.jobTitle) {
      updateStatusText('Please fill in required fields', 'error');
      return;
    }
    
    // Send to background script
    const response = await chrome.runtime.sendMessage({
      type: 'SHEETS_APPEND',
      data: formData
    });
    
    if (response.success) {
      updateStatusText('✅ Job saved successfully!', 'success');
      
      // Close panel after a short delay
      setTimeout(() => {
        handleClose();
      }, 1500);
    } else {
      updateStatusText(`❌ Save failed: ${response.error}`, 'error');
    }
    
  } catch (error) {
    console.error('Save failed:', error);
    updateStatusText(`❌ Save failed: ${error.message}`, 'error');
  } finally {
    isSaving = false;
    updateSaveButton();
  }
}

/**
 * Gets form data from all inputs
 * @returns {Object} Form data object
 */
function getFormData() {
  return {
    companyName: getInputValue('job-tracker-company-name'),
    location: getInputValue('job-tracker-location'),
    jobTitle: getInputValue('job-tracker-job-title'),
    jobId: getInputValue('job-tracker-job-id'),
    jobLink: getInputValue('job-tracker-job-link'),
    applicationDate: getInputValue('job-tracker-application-date')
  };
}

/**
 * Gets value from input field safely
 * @param {string} fieldId - Input field ID
 * @returns {string} Input value or empty string
 */
function getInputValue(fieldId) {
  const field = document.getElementById(fieldId);
  return field ? field.value.trim() : '';
}

/**
 * Handles settings button click
 */
function handleSettings() {
  chrome.runtime.openOptionsPage();
}

/**
 * Handles authentication button click
 */
async function handleAuth() {
  try {
    if (isAuthenticated) {
      // Sign out
      const response = await chrome.runtime.sendMessage({
        type: 'AUTH_SIGN_OUT'
      });
      
      if (response.success) {
        isAuthenticated = false;
        updateAuthButton();
        updateSaveButton();
        updateStatusText('Signed out successfully');
      } else {
        updateStatusText(`Sign out failed: ${response.error}`, 'error');
      }
    } else {
      // Sign in
      const response = await chrome.runtime.sendMessage({
        type: 'AUTH_SIGN_IN'
      });
      
      if (response.success) {
        isAuthenticated = true;
        updateAuthButton();
        updateSaveButton();
        updateStatusText('Signed in successfully!');
      } else {
        updateStatusText(`Sign in failed: ${response.error}`, 'error');
      }
    }
  } catch (error) {
    console.error('Auth action failed:', error);
    updateStatusText(`Authentication failed: ${error.message}`, 'error');
  }
}

/**
 * Handles messages from content script
 */
window.addEventListener('message', (event) => {
  if (event.data.type === 'JOB_TRACKER_UPDATE_DATA') {
    // Update form with new job data
    updateFormData(event.data.jobData);
  }
});

/**
 * Updates form fields with job data
 * @param {Object} jobData - Job data to populate
 */
function updateFormData(jobData) {
  const fields = {
    'job-tracker-company-name': jobData.companyName || '',
    'job-tracker-location': jobData.location || '',
    'job-tracker-job-title': jobData.jobTitle || '',
    'job-tracker-job-id': jobData.jobId || '',
    'job-tracker-job-link': jobData.jobLink || window.location.href
  };
  
  Object.entries(fields).forEach(([fieldId, value]) => {
    const field = document.getElementById(fieldId);
    if (field) {
      field.value = value;
    }
  });
  
  // Re-validate form
  validateForm();
}

console.log('Job Tracker panel script loaded');
