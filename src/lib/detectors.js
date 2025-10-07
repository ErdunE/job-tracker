/**
 * Job site detection and data extraction module
 * Detects job pages and extracts job information from various job sites
 */

import { safeTextContent, safeGetAttribute } from './utils.js';

/**
 * Main detection function that determines if current page is a job posting
 * @param {Window} window - Window object (for testing, defaults to global window)
 * @returns {Object} Detection result with isJob flag and extracted data
 */
export function detectJob(window = globalThis.window) {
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
 * Detects Lever job postings
 * @param {Window} window - Window object
 * @returns {Object} Detection result
 */
function detectLeverJob(window) {
  const url = window.location.href;
  
  // Check if URL matches Lever job pattern
  if (!url.includes('/jobs/') && !url.includes('/postings/')) {
    return { isJob: false };
  }
  
  try {
    const document = window.document;
    
    // Extract job title
    const jobTitle = safeTextContent(document.querySelector('h2.title, h1.title, .posting-headline h1, .posting-headline h2'));
    
    // Extract company name
    const companyName = safeTextContent(document.querySelector('.posting-headline h3, .posting-headline h2, .posting-categories .posting-category'));
    
    // Extract location
    const location = safeTextContent(document.querySelector('.location, .posting-categories .posting-category:last-child'));
    
    // Extract job ID
    const applyButton = document.querySelector('.posting-apply button[data-posting-id]');
    const jobId = safeGetAttribute(applyButton, 'data-posting-id') || 
                  url.split('/').pop().split('?')[0];
    
    const isJob = !!(jobTitle || companyName);
    
    if (isJob) {
      console.log('Lever job detected:', { jobTitle, companyName, location, jobId });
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
    console.error('Lever job detection failed:', error);
    return { isJob: false };
  }
}

/**
 * Detects Greenhouse job postings
 * @param {Window} window - Window object
 * @returns {Object} Detection result
 */
function detectGreenhouseJob(window) {
  const url = window.location.href;
  
  // Check if URL matches Greenhouse job pattern
  if (!url.includes('/jobs/') && !url.includes('/job_applications/')) {
    return { isJob: false };
  }
  
  try {
    const document = window.document;
    
    // Extract job title
    const jobTitle = safeTextContent(document.querySelector('.app-title, h1.app-title, .job-title, h1.job-title'));
    
    // Extract company name from meta tag or page content
    const companyMeta = document.querySelector('meta[property="og:site_name"]');
    const companyName = companyMeta ? 
      safeGetAttribute(companyMeta, 'content') : 
      safeTextContent(document.querySelector('.company-name, .company'));
    
    // Extract location
    const location = safeTextContent(document.querySelector('.location, .job-location, .location-info'));
    
    // Extract job ID from URL or page
    const jobIdMatch = url.match(/\/jobs\/(\d+)/);
    const jobId = jobIdMatch ? jobIdMatch[1] : url.split('/').pop().split('?')[0];
    
    const isJob = !!(jobTitle || companyName);
    
    if (isJob) {
      console.log('Greenhouse job detected:', { jobTitle, companyName, location, jobId });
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
    console.error('Greenhouse job detection failed:', error);
    return { isJob: false };
  }
}

/**
 * Detects Workday job postings
 * @param {Window} window - Window object
 * @returns {Object} Detection result
 */
function detectWorkdayJob(window) {
  const url = window.location.href;
  
  // Check if URL matches Workday job pattern
  if (!url.includes('/job/') && !url.includes('/jobs/')) {
    return { isJob: false };
  }
  
  try {
    const document = window.document;
    
    // Extract job title
    const jobTitle = safeTextContent(document.querySelector('[data-automation-id="jobPostingHeader"] h1, .job-title, h1.job-title, .job-posting-title'));
    
    // Extract company name
    const companyMeta = document.querySelector('meta[property="og:site_name"]');
    const companyName = companyMeta ? 
      safeGetAttribute(companyMeta, 'content') : 
      safeTextContent(document.querySelector('.company-name, .company, .job-company'));
    
    // Extract location - Workday can be tricky, try multiple selectors
    const locationSelectors = [
      '.location',
      '.job-location',
      '[data-automation-id="jobPostingHeader"] .location',
      '.job-details .location'
    ];
    const location = extractFirstMatch(document, locationSelectors);
    
    // Extract job ID from URL
    const jobIdMatch = url.match(/\/job\/(\d+)/);
    const jobId = jobIdMatch ? jobIdMatch[1] : url.split('/').pop().split('?')[0];
    
    const isJob = !!(jobTitle || companyName);
    
    if (isJob) {
      console.log('Workday job detected:', { jobTitle, companyName, location, jobId });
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
    console.error('Workday job detection failed:', error);
    return { isJob: false };
  }
}

/**
 * Detects Indeed job postings
 * @param {Window} window - Window object
 * @returns {Object} Detection result
 */
function detectIndeedJob(window) {
  const url = window.location.href;
  
  // Check if URL matches Indeed job pattern
  if (!url.includes('/viewjob?') && !url.includes('/jobs/')) {
    return { isJob: false };
  }
  
  try {
    const document = window.document;
    
    // Extract job title
    const jobTitle = safeTextContent(document.querySelector('h1.jobsearch-JobInfoHeader-title, .jobsearch-JobInfoHeader-title, h1.job-title'));
    
    // Extract company name
    const companyName = safeTextContent(document.querySelector('.jobsearch-InlineCompanyRating div:first-child, .jobsearch-CompanyInfoContainer .jobsearch-CompanyInfoContainer-companyName'));
    
    // Extract location
    const location = safeTextContent(document.querySelector('.jobsearch-InlineCompanyRating div:nth-child(2), .jobsearch-JobInfoHeader-subtitle, .jobsearch-JobLocation'));
    
    // Extract job ID from URL or data attribute
    const jkMatch = url.match(/[?&]jk=([^&]+)/);
    const jobId = jkMatch ? jkMatch[1] : 
                  safeGetAttribute(document.querySelector('[data-jk]'), 'data-jk') ||
                  url.split('/').pop().split('?')[0];
    
    const isJob = !!(jobTitle || companyName);
    
    if (isJob) {
      console.log('Indeed job detected:', { jobTitle, companyName, location, jobId });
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
    console.error('Indeed job detection failed:', error);
    return { isJob: false };
  }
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
