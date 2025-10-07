/**
 * Job Tracker Popup JavaScript
 * Handles popup interface interactions and status display
 */

/**
 * Popup state
 */
let currentTab = null;
let isAuthenticated = false;
let settings = null;
let detectedJob = null;

/**
 * Initialize popup
 */
document.addEventListener('DOMContentLoaded', initPopup);

/**
 * Initialize popup functionality
 */
async function initPopup() {
  console.log('Job Tracker popup initialized');
  
  try {
    // Get current tab
    await getCurrentTab();
    
    // Load settings
    await loadSettings();
    
    // Set up event listeners
    setupEventListeners();
    
    // Check authentication status
    await checkAuthStatus();
    
    // Update UI based on current state
    updateUI();
    
    // Try to detect job on current page
    if (currentTab && isJobSite(currentTab.url)) {
      await detectJobOnCurrentPage();
    }
    
  } catch (error) {
    console.error('Popup initialization failed:', error);
    updateStatusIndicator('error', 'Initialization failed');
  }
}

/**
 * Sets up all event listeners
 */
function setupEventListeners() {
  // Authentication button
  const authBtn = document.getElementById('auth-button');
  if (authBtn) {
    authBtn.addEventListener('click', handleAuth);
  }
  
  // OAuth2 login button
  const oauthBtn = document.getElementById('oauth-login');
  if (oauthBtn) {
    oauthBtn.addEventListener('click', handleOAuthLogin);
  }
  
  // Settings button
  const settingsBtn = document.getElementById('open-settings');
  if (settingsBtn) {
    settingsBtn.addEventListener('click', openSettings);
  }
  
  // Detect job button
  const detectBtn = document.getElementById('detect-current');
  if (detectBtn) {
    detectBtn.addEventListener('click', handleDetectJob);
  }
  
  // Save job button
  const saveBtn = document.getElementById('save-job');
  if (saveBtn) {
    saveBtn.addEventListener('click', handleSaveJob);
  }
  
  // Footer links
  const helpBtn = document.getElementById('help-btn');
  if (helpBtn) {
    helpBtn.addEventListener('click', showHelp);
  }
  
  const feedbackBtn = document.getElementById('feedback-btn');
  if (feedbackBtn) {
    feedbackBtn.addEventListener('click', showFeedback);
  }
}

/**
 * Gets the current active tab
 */
async function getCurrentTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    currentTab = tab;
    console.log('Current tab:', tab.url);
  } catch (error) {
    console.error('Failed to get current tab:', error);
  }
}

/**
 * Loads extension settings
 */
async function loadSettings() {
  try {
    const response = await chrome.runtime.sendMessage({
      type: 'GET_SETTINGS'
    });
    
    if (response.success) {
      settings = response.data;
      console.log('Settings loaded:', settings);
    }
  } catch (error) {
    console.error('Failed to load settings:', error);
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
 * Updates the status indicator
 * @param {string} status - Status type (connected, error, checking)
 * @param {string} message - Status message
 */
function updateStatusIndicator(status, message) {
  const indicator = document.getElementById('status-indicator');
  const dot = indicator?.querySelector('.status-dot');
  const text = indicator?.querySelector('.status-text');
  
  if (dot) {
    dot.className = `status-dot ${status}`;
  }
  
  if (text) {
    text.textContent = message;
  }
}

/**
 * Updates authentication UI
 */
function updateAuthUI() {
  const authBtn = document.getElementById('auth-button');
  const authText = document.querySelector('.auth-text');
  
  if (authBtn) {
    if (isAuthenticated) {
      authBtn.textContent = 'Sign Out';
      authBtn.className = 'auth-btn signed-in';
    } else {
      authBtn.textContent = 'Sign In';
      authBtn.className = 'auth-btn';
    }
  }
  
  if (authText) {
    authText.textContent = isAuthenticated ? 'Signed in to Google' : 'Not signed in';
  }
}

/**
 * Updates the overall UI based on current state
 */
function updateUI() {
  updateStatusIndicator('connected', 'Ready');
  updateCurrentPageInfo();
  updateConfigurationStatus();
}

/**
 * Updates current page information
 */
function updateCurrentPageInfo() {
  const pageSection = document.getElementById('current-page-section');
  const currentUrl = document.getElementById('current-url');
  const pageStatus = document.getElementById('page-status');
  
  if (!currentTab || !pageSection) return;
  
  if (currentUrl) {
    currentUrl.textContent = currentTab.url;
  }
  
  if (isJobSite(currentTab.url)) {
    pageSection.style.display = 'block';
    if (pageStatus) {
      pageStatus.textContent = 'Job site detected';
      pageStatus.className = 'page-status success';
    }
  } else {
    pageSection.style.display = 'none';
  }
}

/**
 * Updates configuration status display
 */
function updateConfigurationStatus() {
  const sheetStatus = document.getElementById('sheet-status');
  const autoOpenStatus = document.getElementById('auto-open-status');
  
  if (sheetStatus) {
    if (settings?.sheetUrl) {
      sheetStatus.textContent = 'Configured';
      sheetStatus.className = 'config-value configured';
    } else {
      sheetStatus.textContent = 'Not configured';
      sheetStatus.className = 'config-value not-configured';
    }
  }
  
  if (autoOpenStatus) {
    if (settings?.autoOpen !== false) {
      autoOpenStatus.textContent = 'Enabled';
      autoOpenStatus.className = 'config-value configured';
    } else {
      autoOpenStatus.textContent = 'Disabled';
      autoOpenStatus.className = 'config-value not-configured';
    }
  }
}

/**
 * Checks if URL is a supported job site
 * @param {string} url - URL to check
 * @returns {boolean} True if supported job site
 */
function isJobSite(url) {
  if (!url) return false;
  
  const supportedSites = [
    'linkedin.com',
    'lever.co',
    'greenhouse.io',
    'myworkdayjobs.com',
    'indeed.com'
  ];
  
  return supportedSites.some(site => url.includes(site));
}

/**
 * Detects job on current page
 */
async function detectJobOnCurrentPage() {
  if (!currentTab || !isJobSite(currentTab.url)) return;
  
  try {
    // Inject content script to detect job
    const response = await chrome.tabs.sendMessage(currentTab.id, {
      type: 'DETECT_JOB'
    });
    
    if (response && response.success && response.data) {
      detectedJob = response.data;
      showJobData(detectedJob);
    }
    
  } catch (error) {
    console.error('Failed to detect job:', error);
    // Job detection failed, but that's okay
  }
}

/**
 * Shows detected job data in the popup
 * @param {Object} jobData - Job data to display
 */
function showJobData(jobData) {
  const jobSection = document.getElementById('job-data-section');
  const jobPreview = document.getElementById('job-preview');
  
  if (!jobSection || !jobPreview) return;
  
  jobSection.style.display = 'block';
  
  const fields = [
    { label: 'Company', value: jobData.companyName },
    { label: 'Title', value: jobData.jobTitle },
    { label: 'Location', value: jobData.location },
    { label: 'ID', value: jobData.jobId }
  ];
  
  jobPreview.innerHTML = fields
    .filter(field => field.value)
    .map(field => `
      <div class="job-field">
        <span class="job-field-label">${field.label}:</span>
        <span class="job-field-value">${field.value}</span>
      </div>
    `).join('');
}

/**
 * Handles authentication button click
 */
async function handleAuth() {
  const authBtn = document.getElementById('auth-button');
  
  try {
    authBtn.disabled = true;
    authBtn.textContent = isAuthenticated ? 'Signing out...' : 'Signing in...';
    
    const response = await chrome.runtime.sendMessage({
      type: isAuthenticated ? 'AUTH_SIGN_OUT' : 'AUTH_SIGN_IN'
    });
    
    if (response.success) {
      isAuthenticated = !isAuthenticated;
      updateAuthUI();
      updateStatusIndicator('connected', isAuthenticated ? 'Signed in' : 'Signed out');
    } else {
      updateStatusIndicator('error', `Auth failed: ${response.error}`);
    }
    
  } catch (error) {
    console.error('Auth action failed:', error);
    updateStatusIndicator('error', `Auth failed: ${error.message}`);
  } finally {
    authBtn.disabled = false;
    updateAuthUI();
  }
}

/**
 * Handles OAuth2 login button click
 */
async function handleOAuthLogin() {
  const oauthBtn = document.getElementById('oauth-login');
  const statusDiv = document.getElementById('oauth-status');
  
  try {
    oauthBtn.disabled = true;
    oauthBtn.textContent = 'Signing in...';
    
    if (statusDiv) {
      statusDiv.style.display = 'block';
      statusDiv.textContent = 'Opening Google authentication...';
      statusDiv.className = 'status-message info';
    }
    
    const response = await chrome.runtime.sendMessage({
      type: 'OAUTH_LOGIN'
    });
    
    if (response.success) {
      if (statusDiv) {
        statusDiv.textContent = '✅ Successfully signed in to Google!';
        statusDiv.className = 'status-message success';
      }
      updateStatusIndicator('connected', 'OAuth2 login successful');
      
      // Update authentication status
      isAuthenticated = true;
      updateAuthUI();
      
      // Hide status after 3 seconds
      setTimeout(() => {
        if (statusDiv) {
          statusDiv.style.display = 'none';
        }
      }, 3000);
      
    } else {
      if (statusDiv) {
        statusDiv.textContent = `❌ Login failed: ${response.error}`;
        statusDiv.className = 'status-message error';
      }
      updateStatusIndicator('error', `OAuth2 failed: ${response.error}`);
    }
    
  } catch (error) {
    console.error('OAuth2 login failed:', error);
    if (statusDiv) {
      statusDiv.textContent = `❌ Login failed: ${error.message}`;
      statusDiv.className = 'status-message error';
    }
    updateStatusIndicator('error', `OAuth2 failed: ${error.message}`);
  } finally {
    oauthBtn.disabled = false;
    oauthBtn.textContent = '🔐 Sign in with Google';
  }
}

/**
 * Handles detect job button click
 */
async function handleDetectJob() {
  const detectBtn = document.getElementById('detect-current');
  
  try {
    detectBtn.disabled = true;
    detectBtn.textContent = 'Detecting...';
    
    await detectJobOnCurrentPage();
    
    if (detectedJob) {
      updateStatusIndicator('connected', 'Job detected');
    } else {
      updateStatusIndicator('error', 'No job detected on this page');
    }
    
  } catch (error) {
    console.error('Detect job failed:', error);
    updateStatusIndicator('error', 'Detection failed');
  } finally {
    detectBtn.disabled = false;
    detectBtn.textContent = '🔍 Detect Job';
  }
}

/**
 * Handles save job button click
 */
async function handleSaveJob() {
  if (!detectedJob) return;
  
  const saveBtn = document.getElementById('save-job');
  
  try {
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving...';
    
    const response = await chrome.runtime.sendMessage({
      type: 'SHEETS_APPEND',
      data: {
        ...detectedJob,
        applicationDate: new Date().toISOString().split('T')[0]
      }
    });
    
    if (response.success) {
      updateStatusIndicator('connected', 'Job saved successfully!');
      saveBtn.textContent = '✅ Saved';
      setTimeout(() => {
        saveBtn.textContent = '💾 Save to Sheet';
        saveBtn.disabled = false;
      }, 2000);
    } else {
      updateStatusIndicator('error', `Save failed: ${response.error}`);
      saveBtn.textContent = '❌ Failed';
      setTimeout(() => {
        saveBtn.textContent = '💾 Save to Sheet';
        saveBtn.disabled = false;
      }, 2000);
    }
    
  } catch (error) {
    console.error('Save job failed:', error);
    updateStatusIndicator('error', `Save failed: ${error.message}`);
    saveBtn.textContent = '❌ Failed';
    setTimeout(() => {
      saveBtn.textContent = '💾 Save to Sheet';
      saveBtn.disabled = false;
    }, 2000);
  }
}

/**
 * Opens extension settings page
 */
function openSettings() {
  chrome.runtime.openOptionsPage();
}

/**
 * Shows help information
 */
function showHelp() {
  alert(`Job Tracker Help

Quick Start:
1. Click "Settings" to configure your Google Sheet
2. Sign in to Google when prompted
3. Visit job posting pages - the panel will appear automatically
4. Fill in any missing information and save

Supported Sites:
• LinkedIn Jobs
• Lever
• Greenhouse  
• Workday
• Indeed

Need more help? Check the full guide in Settings.`);
}

/**
 * Shows feedback information
 */
function showFeedback() {
  alert(`Job Tracker Feedback

We'd love to hear from you!

• Report bugs or issues
• Suggest new features  
• Share your experience

Please contact us through the Chrome Web Store or GitHub repository.`);
}

console.log('Job Tracker popup script loaded');
