/**
 * Background service worker for Job Tracker extension
 * Handles message routing, authentication, and Google Sheets API calls
 */

console.log('🚀 Job Tracker background service worker starting...');
console.log('✅ Updated OAuth Client ID applied successfully');

/**
 * OAuth2 Configuration
 */
const CLIENT_ID = '970999921203-vkhnog33lh17kcos1ankdv5oqipob167.apps.googleusercontent.com';
const REDIRECT_URI = `https://${chrome.runtime.id}.chromiumapp.org/`;
const SCOPES = 'https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/spreadsheets';

/**
 * Message types handled by the background script
 */
const MESSAGE_TYPES = {
  AUTH_SIGN_IN: 'AUTH_SIGN_IN',
  AUTH_SIGN_OUT: 'AUTH_SIGN_OUT',
  AUTH_STATUS: 'AUTH_STATUS',
  OAUTH_LOGIN: 'OAUTH_LOGIN',
  OAUTH_LOGIN_ALT: 'OAUTH_LOGIN_ALT',
  SHEETS_APPEND: 'SHEETS_APPEND',
  PING_SHEET: 'PING_SHEET',
  GET_SETTINGS: 'GET_SETTINGS'
};

/**
 * Handles incoming messages from content scripts, popup, and options page
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Background received message:', message.type);
  
  // Handle async operations
  handleMessage(message, sender, sendResponse);
  return true; // Keep message channel open for async response
});

/**
 * Processes messages and routes to appropriate handlers
 * @param {Object} message - Message object
 * @param {Object} sender - Message sender info
 * @param {Function} sendResponse - Response callback
 */
async function handleMessage(message, sender, sendResponse) {
  try {
    switch (message.type) {
      case MESSAGE_TYPES.AUTH_SIGN_IN:
        await handleSignIn(sendResponse);
        break;
        
      case MESSAGE_TYPES.AUTH_SIGN_OUT:
        await handleSignOut(sendResponse);
        break;
        
      case MESSAGE_TYPES.AUTH_STATUS:
        await handleAuthStatus(sendResponse);
        break;
        
      case MESSAGE_TYPES.OAUTH_LOGIN:
        await handleOAuthLogin(sendResponse);
        break;
        
      case MESSAGE_TYPES.OAUTH_LOGIN_ALT:
        await handleOAuthLoginAlternative(sendResponse);
        break;
        
      case MESSAGE_TYPES.SHEETS_APPEND:
        await handleSheetsAppend(message.data, sendResponse);
        break;
        
      case MESSAGE_TYPES.PING_SHEET:
        await handlePingSheet(message.data, sendResponse);
        break;
        
      case MESSAGE_TYPES.GET_SETTINGS:
        await handleGetSettings(sendResponse);
        break;
        
      default:
        console.warn('Unknown message type:', message.type);
        sendResponse({ success: false, error: 'Unknown message type' });
    }
  } catch (error) {
    console.error('Message handling failed:', error);
    sendResponse({ success: false, error: error.message });
  }
}

/**
 * Handles OAuth2 login using Chrome Identity API
 * @param {Function} sendResponse - Response callback
 */
async function handleOAuthLogin(sendResponse) {
  try {
    console.log('🔐 Starting OAuth2 login process...');
    console.log('📋 Client ID:', CLIENT_ID);
    console.log('🆔 Extension ID:', chrome.runtime.id);
    console.log('🔗 Redirect URI:', REDIRECT_URI);
    
    // Construct OAuth URL with proper parameters
    const authUrl = new URL('https://accounts.google.com/o/oauth2/auth');
    authUrl.searchParams.set('client_id', CLIENT_ID);
    authUrl.searchParams.set('response_type', 'token');
    authUrl.searchParams.set('redirect_uri', REDIRECT_URI);
    authUrl.searchParams.set('scope', SCOPES);
    authUrl.searchParams.set('prompt', 'consent');
    
    const finalAuthUrl = authUrl.toString();
    console.log('🚀 Launching OAuth2 flow with URL:', finalAuthUrl);
    
    // Launch the OAuth flow
    chrome.identity.launchWebAuthFlow(
      { 
        url: finalAuthUrl, 
        interactive: true 
      },
      (redirectUrl) => {
        console.log('📥 OAuth2 callback received');
        console.log('🔍 Redirect URL:', redirectUrl);
        console.log('❌ Chrome runtime last error:', chrome.runtime.lastError);
        
        // Check for Chrome runtime errors
        if (chrome.runtime.lastError) {
          const errorMessage = chrome.runtime.lastError.message || 'Unknown Chrome runtime error';
          console.error('❌ OAuth2 Chrome runtime error:', errorMessage);
          console.error('❌ Full error object:', chrome.runtime.lastError);
          
          sendResponse({ 
            success: false, 
            error: `Chrome Identity API error: ${errorMessage}` 
          });
          return;
        }
        
        // Check if we got a redirect URL
        if (!redirectUrl) {
          console.error('❌ No redirect URL received from OAuth flow');
          sendResponse({ 
            success: false, 
            error: 'No redirect URL received. User may have cancelled or popup was blocked.' 
          });
          return;
        }
        
        console.log('✅ OAuth2 redirect URL received:', redirectUrl);
        
        try {
          // Parse the redirect URL to extract the access token
          const url = new URL(redirectUrl);
          console.log('🔍 Parsing URL:', url.href);
          console.log('🔍 URL hash:', url.hash);
          
          // Check if there's an error in the URL
          const urlParams = new URLSearchParams(url.search);
          const urlError = urlParams.get('error');
          if (urlError) {
            console.error('❌ OAuth2 URL error:', urlError);
            const errorDescription = urlParams.get('error_description') || 'No description provided';
            sendResponse({ 
              success: false, 
              error: `OAuth error: ${urlError} - ${errorDescription}` 
            });
            return;
          }
          
          // Extract token from hash
          const hash = url.hash.substring(1); // Remove the # character
          console.log('🔍 Hash parameters:', hash);
          
          if (!hash) {
            console.error('❌ No hash parameters in redirect URL');
            sendResponse({ 
              success: false, 
              error: 'No hash parameters found in redirect URL' 
            });
            return;
          }
          
          const params = new URLSearchParams(hash);
          console.log('🔍 Parsed hash parameters:', Array.from(params.entries()));
          
          const accessToken = params.get('access_token');
          const expiresIn = params.get('expires_in');
          const tokenType = params.get('token_type');
          const scope = params.get('scope');
          const error = params.get('error');
          
          console.log('🔑 Access token:', accessToken ? `${accessToken.substring(0, 20)}...` : 'None');
          console.log('⏰ Expires in:', expiresIn);
          console.log('🏷️ Token type:', tokenType);
          console.log('🎯 Scope:', scope);
          console.log('❌ Error:', error);
          
          if (error) {
            console.error('❌ OAuth2 hash error:', error);
            const errorDescription = params.get('error_description') || 'No description provided';
            sendResponse({ 
              success: false, 
              error: `OAuth error: ${error} - ${errorDescription}` 
            });
            return;
          }
          
          if (!accessToken) {
            console.error('❌ No access token found in redirect URL hash');
            sendResponse({ 
              success: false, 
              error: 'No access token found in OAuth response' 
            });
            return;
          }
          
          if (!expiresIn) {
            console.error('❌ No expiration time found in redirect URL hash');
            sendResponse({ 
              success: false, 
              error: 'No expiration time found in OAuth response' 
            });
            return;
          }
          
          // Calculate expiration time (subtract 60 seconds for safety margin)
          const expiresAt = Date.now() + (parseInt(expiresIn) - 60) * 1000;
          console.log('📅 Token expires at:', new Date(expiresAt).toLocaleString());
          
          // Store token in Chrome storage
          const authData = {
            access_token: accessToken,
            token_expires_at: expiresAt,
            auth: {
              accessToken: accessToken,
              expiresAt: expiresAt
            }
          };
          
          console.log('💾 Storing auth data...');
          chrome.storage.local.set(authData, () => {
            if (chrome.runtime.lastError) {
              console.error('❌ Failed to store auth data:', chrome.runtime.lastError);
              sendResponse({ 
                success: false, 
                error: `Failed to store auth data: ${chrome.runtime.lastError.message}` 
              });
              return;
            }
            
            console.log('✅ Access token stored successfully');
            sendResponse({ 
              success: true, 
              token: accessToken, 
              expiresAt: expiresAt 
            });
            
            // Show success notification
            chrome.notifications.create({
              type: 'basic',
              iconUrl: 'assets/icon48.png',
              title: 'Job Tracker',
              message: 'Successfully signed in to Google!'
            });
          });
          
        } catch (parseError) {
          console.error('❌ Error parsing OAuth2 response:', parseError);
          sendResponse({ 
            success: false, 
            error: `Failed to parse OAuth response: ${parseError.message}` 
          });
        }
      }
    );
    
  } catch (error) {
    console.error('❌ OAuth2 login setup failed:', error);
    sendResponse({ 
      success: false, 
      error: `OAuth setup failed: ${error.message}` 
    });
    
    // Show error notification
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'assets/icon48.png',
      title: 'Job Tracker - Sign In Failed',
      message: error.message
    });
  }
}

/**
 * Handles authentication sign-in (fallback method)
 * @param {Function} sendResponse - Response callback
 */
async function handleSignIn(sendResponse) {
  // First try the improved OAuth2 login method
  await handleOAuthLogin(sendResponse);
}

/**
 * Alternative OAuth2 method using chrome.identity.getAuthToken
 * @param {Function} sendResponse - Response callback
 */
async function handleOAuthLoginAlternative(sendResponse) {
  try {
    console.log('🔐 Trying alternative OAuth2 method with chrome.identity.getAuthToken...');
    
    // Try using chrome.identity.getAuthToken (requires oauth2 in manifest)
    chrome.identity.getAuthToken({ interactive: true }, (token) => {
      if (chrome.runtime.lastError) {
        console.error('❌ Alternative OAuth failed:', chrome.runtime.lastError);
        sendResponse({ 
          success: false, 
          error: `Alternative OAuth failed: ${chrome.runtime.lastError.message}` 
        });
        return;
      }
      
      if (!token) {
        console.error('❌ No token received from alternative OAuth');
        sendResponse({ 
          success: false, 
          error: 'No token received from alternative OAuth method' 
        });
        return;
      }
      
      console.log('✅ Alternative OAuth token received:', token.substring(0, 20) + '...');
      
      // Store token (set expiration to 1 hour from now)
      const expiresAt = Date.now() + (3600 - 60) * 1000; // 1 hour minus 1 minute
      
      const authData = {
        access_token: token,
        token_expires_at: expiresAt,
        auth: {
          accessToken: token,
          expiresAt: expiresAt
        }
      };
      
      chrome.storage.local.set(authData, () => {
        if (chrome.runtime.lastError) {
          console.error('❌ Failed to store alternative auth data:', chrome.runtime.lastError);
          sendResponse({ 
            success: false, 
            error: `Failed to store auth data: ${chrome.runtime.lastError.message}` 
          });
          return;
        }
        
        console.log('✅ Alternative OAuth token stored successfully');
        sendResponse({ 
          success: true, 
          token: token, 
          expiresAt: expiresAt 
        });
        
        // Show success notification
        chrome.notifications.create({
          type: 'basic',
          iconUrl: 'assets/icon48.png',
          title: 'Job Tracker',
          message: 'Successfully signed in to Google (alternative method)!'
        });
      });
    });
    
  } catch (error) {
    console.error('❌ Alternative OAuth setup failed:', error);
    sendResponse({ 
      success: false, 
      error: `Alternative OAuth setup failed: ${error.message}` 
    });
  }
}

/**
 * Handles authentication sign-out
 * @param {Function} sendResponse - Response callback
 */
async function handleSignOut(sendResponse) {
  try {
    await chrome.storage.local.remove(['access_token', 'token_expires_at', 'auth']);
    sendResponse({ success: true });
    
    // Show success notification
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'assets/icon48.png',
      title: 'Job Tracker',
      message: 'Successfully signed out!'
    });
    
  } catch (error) {
    console.error('Sign-out failed:', error);
    sendResponse({ success: false, error: error.message });
  }
}

/**
 * Handles authentication status check
 * @param {Function} sendResponse - Response callback
 */
async function handleAuthStatus(sendResponse) {
  try {
    const result = await chrome.storage.local.get(['access_token', 'token_expires_at']);
    const now = Date.now();
    
    if (!result.access_token) {
      sendResponse({ success: true, data: { isSignedIn: false } });
      return;
    }
    
    // Check if token is still valid
    if (now >= result.token_expires_at) {
      sendResponse({ success: true, data: { isSignedIn: false } });
      return;
    }
    
    sendResponse({ 
      success: true, 
      data: { 
        isSignedIn: true, 
        expiresAt: result.token_expires_at 
      } 
    });
    
  } catch (error) {
    console.error('Auth status check failed:', error);
    sendResponse({ success: false, error: error.message });
  }
}

/**
 * Gets a valid access token
 * @returns {Promise<string>}
 */
async function getValidToken() {
  const result = await chrome.storage.local.get(['access_token', 'token_expires_at']);
  
  if (!result.access_token) {
    throw new Error('No access token found. Please sign in first.');
  }
  
  // Check if token is expired (with 5 minute buffer)
  const now = Date.now();
  const bufferTime = 5 * 60 * 1000; // 5 minutes
  
  if (now >= (result.token_expires_at - bufferTime)) {
    throw new Error('Access token expired. Please sign in again.');
  }
  
  return result.access_token;
}

/**
 * Handles appending data to Google Sheets
 * @param {Object} data - Sheet data to append
 * @param {Function} sendResponse - Response callback
 */
async function handleSheetsAppend(data, sendResponse) {
  try {
    const settings = await getSettings();
    
    if (!settings.spreadsheetId) {
      throw new Error('No Google Sheet configured. Please open Options to set up your sheet.');
    }
    
    const token = await getValidToken();
    
    // Prepare values array in the correct order: [company, location, jobTitle, jobId, jobLink, applicationDate]
    const values = [
      '', // Empty first column for row numbers
      data.companyName || '',
      data.location || '',
      data.jobTitle || '',
      data.jobId || '',
      data.jobLink || '',
      data.applicationDate || new Date().toISOString().split('T')[0]
    ];
    
    const range = `${settings.sheetName || 'Sheet1'}!A:G`;
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${settings.spreadsheetId}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ values: [values] })
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Sheets API error: ${response.status} ${errorText}`);
    }
    
    sendResponse({ success: true });
    
    // Show success notification
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'assets/icon48.png',
      title: 'Job Tracker',
      message: 'Job saved to Google Sheet successfully!'
    });
    
  } catch (error) {
    console.error('Sheets append failed:', error);
    sendResponse({ success: false, error: error.message });
    
    // Show error notification
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'assets/icon48.png',
      title: 'Job Tracker - Save Failed',
      message: error.message
    });
  }
}

/**
 * Handles pinging Google Sheet to verify access
 * @param {Object} data - Sheet configuration data
 * @param {Function} sendResponse - Response callback
 */
async function handlePingSheet(data, sendResponse) {
  try {
    const token = await getValidToken();
    const range = `${data.sheetName || 'Sheet1'}!A1`;
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${data.spreadsheetId}/values/${encodeURIComponent(range)}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (response.ok) {
      sendResponse({ success: true });
      
      // Show success notification
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'assets/icon48.png',
        title: 'Job Tracker',
        message: 'Google Sheet connection verified!'
      });
    } else {
      throw new Error(`Sheet ping failed: ${response.status}`);
    }
    
  } catch (error) {
    console.error('Sheet ping failed:', error);
    sendResponse({ success: false, error: error.message });
    
    // Show error notification
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'assets/icon48.png',
      title: 'Job Tracker - Connection Failed',
      message: error.message
    });
  }
}

/**
 * Handles getting extension settings
 * @param {Function} sendResponse - Response callback
 */
async function handleGetSettings(sendResponse) {
  try {
    const settings = await getSettings();
    sendResponse({ success: true, data: settings });
  } catch (error) {
    console.error('Get settings failed:', error);
    sendResponse({ success: false, error: error.message });
  }
}

/**
 * Gets extension settings from storage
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
    const result = await chrome.storage.local.get(['settings']);
    return { ...DEFAULT_SETTINGS, ...result.settings };
  } catch (error) {
    console.error('Failed to get settings:', error);
    return DEFAULT_SETTINGS;
  }
}

/**
 * Handles extension installation and updates
 */
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Job Tracker extension installed/updated:', details);
  
  if (details.reason === 'install') {
    // Show welcome notification
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'assets/icon48.png',
      title: 'Job Tracker Installed',
      message: 'Welcome! Please open Options to configure your Google Sheet.'
    });
  }
});

/**
 * Handles tab updates to potentially inject content scripts
 */
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    // Check if this is a supported job site
    const supportedSites = [
      'linkedin.com',
      'lever.co',
      'greenhouse.io',
      'myworkdayjobs.com',
      'indeed.com'
    ];
    
    const isSupportedSite = supportedSites.some(site => tab.url.includes(site));
    
    if (isSupportedSite) {
      console.log('Detected job site:', tab.url);
      // Content script will be injected automatically via manifest
    }
  }
});

console.log('Job Tracker background service worker loaded');
console.log('Extension ID:', chrome.runtime.id);
console.log('Redirect URI:', REDIRECT_URI);