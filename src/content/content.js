/**
 * Content script for Job Tracker extension
 * Detects job pages and injects the floating panel
 */

/**
 * Content script state
 */
let isPanelVisible = false;
let currentJobData = null;
let settings = null;
let mutationObserver = null;

/**
 * Initialize content script
 */
async function init() {
  console.log('Job Tracker content script loaded');
  
  try {
    // Load settings
    settings = await getSettings();
    console.log('Settings loaded:', settings);
    
    // Check if this site is enabled
    const hostname = window.location.hostname.toLowerCase();
    const siteEnabled = isSiteEnabled(hostname);
    
    if (!siteEnabled) {
      console.log('Site not enabled:', hostname);
      return;
    }
    
    // Start job detection
    startJobDetection();
    
    // Add manual trigger button
    addManualTriggerButton();
    
  } catch (error) {
    console.error('Content script initialization failed:', error);
  }
}

/**
 * Gets extension settings
 * @returns {Promise<Object>}
 */
async function getSettings() {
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
  
  try {
    const response = await chrome.runtime.sendMessage({
      type: 'GET_SETTINGS'
    });
    
    if (response.success) {
      return { ...DEFAULT_SETTINGS, ...response.data };
    }
    return DEFAULT_SETTINGS;
  } catch (error) {
    console.error('Failed to get settings:', error);
    return DEFAULT_SETTINGS;
  }
}

/**
 * Checks if the current site is enabled in settings
 * @param {string} hostname - Current page hostname
 * @returns {boolean} True if site is enabled
 */
function isSiteEnabled(hostname) {
  if (!settings || !settings.enabledSites) {
    return true; // Default to enabled if no settings
  }
  
  if (hostname.includes('linkedin.com')) {
    return settings.enabledSites.linkedin !== false;
  } else if (hostname.includes('lever.co')) {
    return settings.enabledSites.lever !== false;
  } else if (hostname.includes('greenhouse.io')) {
    return settings.enabledSites.greenhouse !== false;
  } else if (hostname.includes('myworkdayjobs.com')) {
    return settings.enabledSites.workday !== false;
  } else if (hostname.includes('indeed.com')) {
    return settings.enabledSites.indeed !== false;
  }
  
  return true;
}

/**
 * Starts job detection with mutation observer
 */
function startJobDetection() {
  // Initial detection
  detectAndShowPanel();
  
  // Set up mutation observer for dynamic content
  if (mutationObserver) {
    mutationObserver.disconnect();
  }
  
  mutationObserver = new MutationObserver((mutations) => {
    // Debounce detection to avoid excessive calls
    clearTimeout(window.jobTrackerDetectionTimeout);
    window.jobTrackerDetectionTimeout = setTimeout(() => {
      detectAndShowPanel();
    }, 500);
  });
  
  mutationObserver.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true
  });
}

/**
 * Detects job and shows panel if appropriate
 */
async function detectAndShowPanel() {
  try {
    const result = detectJob(window);
    
    if (result.isJob && result.data) {
      console.log('Job detected:', result.data);
      currentJobData = result.data;
      
      // Show panel if auto-open is enabled
      if (settings && settings.autoOpen !== false) {
        showPanel(result.data);
      }
    } else {
      // Hide panel if not a job page
      if (isPanelVisible) {
        hidePanel();
      }
    }
  } catch (error) {
    console.error('Job detection failed:', error);
  }
}

/**
 * Main detection function that determines if current page is a job posting
 * @param {Window} window - Window object
 * @returns {Object} Detection result with isJob flag and extracted data
 */
function detectJob(window = globalThis.window) {
  if (!window || !window.location) {
    return { isJob: false };
  }
  
  const hostname = window.location.hostname.toLowerCase();
  const url = window.location.href;
  
  console.log('Detecting job on:', hostname, url);
  
  try {
    // Route to appropriate detector based on hostname
    if (hostname.includes('linkedin.com')) {
      return detectLinkedInJob(window);
    } else if (hostname.includes('lever.co')) {
      return detectLeverJob(window);
    } else if (hostname.includes('greenhouse.io')) {
      return detectGreenhouseJob(window);
    } else if (hostname.includes('myworkdayjobs.com')) {
      return detectWorkdayJob(window);
    } else if (hostname.includes('indeed.com')) {
      return detectIndeedJob(window);
    }
    
    return { isJob: false };
  } catch (error) {
    console.error('Job detection failed:', error);
    return { isJob: false };
  }
}

/**
 * Detects LinkedIn job postings
 * @param {Window} window - Window object
 * @returns {Object} Detection result
 */
function detectLinkedInJob(window) {
  const url = window.location.href;
  
  // Check if URL matches LinkedIn job pattern
  if (!url.includes('/jobs/view/') && !url.includes('/jobs/')) {
    return { isJob: false };
  }
  
  try {
    const document = window.document;
    
    // Extract job title
    const titleSelectors = [
      '.top-card-layout__title',
      '[data-test-job-title]',
      'h1.job-details-jobs-unified-top-card__job-title',
      '.job-details-jobs-unified-top-card__job-title'
    ];
    const jobTitle = extractFirstMatch(document, titleSelectors);
    
    // Extract company name
    const companySelectors = [
      '.topcard__org-name-link',
      '.topcard__flavor a',
      '.job-details-jobs-unified-top-card__company-name a',
      '.job-details-jobs-unified-top-card__company-name'
    ];
    const companyName = extractFirstMatch(document, companySelectors);
    
    // Extract location
    const locationSelectors = [
      '.topcard__flavor--bullet',
      '.job-details-jobs-unified-top-card__bullet',
      '.job-details-jobs-unified-top-card__location'
    ];
    const location = extractFirstMatch(document, locationSelectors);
    
    // Extract job ID from URL
    const jobIdMatch = url.match(/\/jobs\/view\/(\d+)/);
    const jobId = jobIdMatch ? jobIdMatch[1] : '';
    
    const isJob = !!(jobTitle || companyName);
    
    if (isJob) {
      console.log('LinkedIn job detected:', { jobTitle, companyName, location, jobId });
    }
    
    return {
      isJob,
      data: isJob ? {
        companyName,
        location,
        jobTitle,
        jobId,
        jobLink: url
      } : null
    };
  } catch (error) {
    console.error('LinkedIn job detection failed:', error);
    return { isJob: false };
  }
}

/**
 * Detects other job sites (simplified for now)
 */
function detectLeverJob(window) {
  return { isJob: false }; // Simplified for testing
}

function detectGreenhouseJob(window) {
  return { isJob: false }; // Simplified for testing
}

function detectWorkdayJob(window) {
  return { isJob: false }; // Simplified for testing
}

function detectIndeedJob(window) {
  return { isJob: false }; // Simplified for testing
}

/**
 * Helper function to extract text from the first matching selector
 * @param {Document} document - Document object
 * @param {Array<string>} selectors - Array of CSS selectors to try
 * @returns {string} First matching text content or empty string
 */
function extractFirstMatch(document, selectors) {
  for (const selector of selectors) {
    const element = document.querySelector(selector);
    if (element) {
      const text = safeTextContent(element);
      if (text) {
        return text;
      }
    }
  }
  return '';
}

/**
 * Safely extracts text content from a DOM element
 * @param {Element|null} element - DOM element to extract text from
 * @param {string} [fallback=''] - Fallback value if element is null or empty
 * @returns {string} Extracted text content or fallback
 */
function safeTextContent(element, fallback = '') {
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
 * Shows the floating panel with job data
 * @param {Object} jobData - Job data to populate
 */
function showPanel(jobData) {
  if (isPanelVisible) {
    return;
  }
  
  try {
    // Create simple panel without shadow DOM for now
    const panel = document.createElement('div');
    panel.id = 'job-tracker-panel';
    panel.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      width: 350px;
      background: white;
      border: 1px solid #e1e5e9;
      border-radius: 12px;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);
      z-index: 10000;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
    `;
    
    panel.innerHTML = `
      <div style="background: linear-gradient(135deg, #0077b5 0%, #005885 100%); color: white; padding: 16px 20px; border-radius: 12px 12px 0 0;">
        <h3 style="margin: 0; font-size: 16px; display: flex; align-items: center; justify-content: space-between;">
          📋 Job Tracker
          <button id="job-tracker-close" style="background: none; border: none; color: white; font-size: 20px; cursor: pointer;">×</button>
        </h3>
      </div>
      <div style="padding: 20px;">
        <div style="margin-bottom: 16px;">
          <label style="display: block; font-weight: 500; margin-bottom: 6px; color: #333;">Company Name</label>
          <input type="text" id="job-tracker-company" value="${jobData.companyName || ''}" style="width: 100%; padding: 10px 12px; border: 1px solid #d1d5db; border-radius: 6px; font-size: 14px;">
        </div>
        <div style="margin-bottom: 16px;">
          <label style="display: block; font-weight: 500; margin-bottom: 6px; color: #333;">Job Title</label>
          <input type="text" id="job-tracker-title" value="${jobData.jobTitle || ''}" style="width: 100%; padding: 10px 12px; border: 1px solid #d1d5db; border-radius: 6px; font-size: 14px;">
        </div>
        <div style="margin-bottom: 16px;">
          <label style="display: block; font-weight: 500; margin-bottom: 6px; color: #333;">Location</label>
          <input type="text" id="job-tracker-location" value="${jobData.location || ''}" style="width: 100%; padding: 10px 12px; border: 1px solid #d1d5db; border-radius: 6px; font-size: 14px;">
        </div>
        <div style="margin-bottom: 16px;">
          <label style="display: block; font-weight: 500; margin-bottom: 6px; color: #333;">Job ID</label>
          <input type="text" id="job-tracker-jobid" value="${jobData.jobId || ''}" style="width: 100%; padding: 10px 12px; border: 1px solid #d1d5db; border-radius: 6px; font-size: 14px;">
        </div>
        <div style="margin-bottom: 16px;">
          <label style="display: block; font-weight: 500; margin-bottom: 6px; color: #333;">Application Date</label>
          <input type="date" id="job-tracker-date" value="${new Date().toISOString().split('T')[0]}" style="width: 100%; padding: 10px 12px; border: 1px solid #d1d5db; border-radius: 6px; font-size: 14px;">
        </div>
        <div style="display: flex; gap: 8px; margin-top: 20px;">
          <button id="job-tracker-save" style="flex: 1; background: #0077b5; color: white; border: none; padding: 10px 16px; border-radius: 6px; font-size: 13px; font-weight: 500; cursor: pointer;">💾 Save</button>
          <button id="job-tracker-cancel" style="flex: 1; background: white; color: #374151; border: 1px solid #d1d5db; padding: 10px 16px; border-radius: 6px; font-size: 13px; font-weight: 500; cursor: pointer;">Cancel</button>
        </div>
      </div>
    `;
    
    document.body.appendChild(panel);
    isPanelVisible = true;
    
    // Set up event listeners
    document.getElementById('job-tracker-close').addEventListener('click', hidePanel);
    document.getElementById('job-tracker-cancel').addEventListener('click', hidePanel);
    document.getElementById('job-tracker-save').addEventListener('click', handleSave);
    
    console.log('Job Tracker panel shown');
    
  } catch (error) {
    console.error('Failed to show panel:', error);
  }
}

/**
 * Hides the floating panel
 */
function hidePanel() {
  const panel = document.getElementById('job-tracker-panel');
  if (panel) {
    panel.remove();
    isPanelVisible = false;
    console.log('Job Tracker panel hidden');
  }
}

/**
 * Handles save button click
 */
async function handleSave() {
  try {
    const formData = {
      companyName: document.getElementById('job-tracker-company').value,
      jobTitle: document.getElementById('job-tracker-title').value,
      location: document.getElementById('job-tracker-location').value,
      jobId: document.getElementById('job-tracker-jobid').value,
      jobLink: window.location.href,
      applicationDate: document.getElementById('job-tracker-date').value
    };
    
    // Send to background script
    const response = await chrome.runtime.sendMessage({
      type: 'SHEETS_APPEND',
      data: formData
    });
    
    if (response.success) {
      console.log('Job saved successfully');
      hidePanel();
    } else {
      console.error('Save failed:', response.error);
      alert(`Save failed: ${response.error}`);
    }
    
  } catch (error) {
    console.error('Save handler failed:', error);
    alert(`Save failed: ${error.message}`);
  }
}

/**
 * Adds manual trigger button to the page
 */
function addManualTriggerButton() {
  // Only add if not already present
  if (document.getElementById('job-tracker-manual-trigger')) {
    return;
  }
  
  const button = document.createElement('button');
  button.id = 'job-tracker-manual-trigger';
  button.innerHTML = '📋';
  button.title = 'Job Tracker';
  button.style.cssText = `
    position: fixed;
    bottom: 20px;
    right: 20px;
    width: 50px;
    height: 50px;
    border-radius: 50%;
    background: #0077b5;
    color: white;
    border: none;
    font-size: 20px;
    cursor: pointer;
    z-index: 9999;
    box-shadow: 0 2px 10px rgba(0,0,0,0.3);
  `;
  
  button.addEventListener('click', () => {
    if (isPanelVisible) {
      hidePanel();
    } else {
      detectAndShowPanel();
    }
  });
  
  document.body.appendChild(button);
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}