/**
 * Google OAuth authentication module for Job Tracker extension
 * Handles OAuth flow, token management, and automatic re-authentication
 */

// Google OAuth Client ID for Job Tracker Extension
const CLIENT_ID = '970999921203-rt2a8kl0ur2hkpsbq3loch6ask4bl8t4.apps.googleusercontent.com';

/**
 * Initiates Google OAuth sign-in flow
 * @returns {Promise<{accessToken: string, expiresAt: number}>}
 */
export async function signIn() {
  try {
    const redirectUri = chrome.identity.getRedirectURL();
    console.log('OAuth redirect URI:', redirectUri);
    
    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authUrl.searchParams.set('client_id', CLIENT_ID);
    authUrl.searchParams.set('response_type', 'token');
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('scope', 'https://www.googleapis.com/auth/spreadsheets');
    authUrl.searchParams.set('prompt', 'consent');
    authUrl.searchParams.set('access_type', 'online');
    
    console.log('Launching OAuth flow...');
    const responseUrl = await chrome.identity.launchWebAuthFlow({
      url: authUrl.toString(),
      interactive: true
    });
    
    // Parse the response URL to extract access token
    const url = new URL(responseUrl);
    const hash = url.hash.substring(1); // Remove the # character
    const params = new URLSearchParams(hash);
    
    const accessToken = params.get('access_token');
    const expiresIn = parseInt(params.get('expires_in'));
    const error = params.get('error');
    
    if (error) {
      throw new Error(`OAuth error: ${error} - ${params.get('error_description')}`);
    }
    
    if (!accessToken || !expiresIn) {
      throw new Error('Failed to obtain access token from OAuth response');
    }
    
    // Calculate expiration time (subtract 60 seconds for safety margin)
    const expiresAt = Date.now() + (expiresIn - 60) * 1000;
    
    // Save token to storage
    await saveAuth({ accessToken, expiresAt });
    
    console.log('OAuth sign-in successful');
    return { accessToken, expiresAt };
    
  } catch (error) {
    console.error('OAuth sign-in failed:', error);
    throw new Error(`Sign-in failed: ${error.message}`);
  }
}

/**
 * Gets a valid access token, automatically re-authenticating if expired
 * @returns {Promise<string>}
 */
export async function getValidToken() {
  try {
    const auth = await getAuth();
    
    if (!auth || !auth.accessToken) {
      console.log('No stored token, initiating sign-in...');
      const result = await signIn();
      return result.accessToken;
    }
    
    // Check if token is expired (with 5 minute buffer)
    const now = Date.now();
    const bufferTime = 5 * 60 * 1000; // 5 minutes
    
    if (now >= (auth.expiresAt - bufferTime)) {
      console.log('Token expired or expiring soon, re-authenticating...');
      const result = await signIn();
      return result.accessToken;
    }
    
    console.log('Using cached valid token');
    return auth.accessToken;
    
  } catch (error) {
    console.error('Failed to get valid token:', error);
    throw error;
  }
}

/**
 * Signs out the user by clearing stored authentication data
 * @returns {Promise<void>}
 */
export async function signOut() {
  try {
    await chrome.storage.local.remove(['auth']);
    console.log('User signed out successfully');
  } catch (error) {
    console.error('Sign-out failed:', error);
    throw new Error(`Sign-out failed: ${error.message}`);
  }
}

/**
 * Gets current authentication status
 * @returns {Promise<{isSignedIn: boolean, expiresAt?: number}>}
 */
export async function getAuthStatus() {
  try {
    const auth = await getAuth();
    const now = Date.now();
    
    if (!auth || !auth.accessToken) {
      return { isSignedIn: false };
    }
    
    // Check if token is still valid
    if (now >= auth.expiresAt) {
      return { isSignedIn: false };
    }
    
    return { 
      isSignedIn: true, 
      expiresAt: auth.expiresAt 
    };
  } catch (error) {
    console.error('Failed to get auth status:', error);
    return { isSignedIn: false };
  }
}

/**
 * Saves authentication data to storage
 * @param {Object} authData - Authentication data to save
 * @param {string} authData.accessToken - OAuth access token
 * @param {number} authData.expiresAt - Token expiration timestamp
 */
async function saveAuth(authData) {
  await chrome.storage.local.set({ auth: authData });
}

/**
 * Retrieves authentication data from storage
 * @returns {Promise<{accessToken: string, expiresAt: number} | null>}
 */
async function getAuth() {
  const result = await chrome.storage.local.get(['auth']);
  return result.auth || null;
}
