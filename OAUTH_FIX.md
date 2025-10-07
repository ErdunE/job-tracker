# 🔧 Google Cloud Console Configuration Fix

## ❌ Current Issue
**Error 400: redirect_uri_mismatch**

The OAuth flow is working, but Google Cloud Console doesn't have the correct redirect URI authorized.

## 📋 Extension Details
- **Extension ID**: `keklbpamlipeaehljcecbihpbielbdca`
- **Client ID**: `970999921203-rt2a8kl0ur2hkpsbq3loch6ask4bl8t4.apps.googleusercontent.com`
- **Required Redirect URI**: `https://keklbpamlipeaehljcecbihpbielbdca.chromiumapp.org/`

## 🔧 Fix Steps

### Step 1: Open Google Cloud Console
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select your project (the one with the Job Tracker OAuth client)

### Step 2: Navigate to Credentials
1. In the left sidebar, click **"APIs & Services"**
2. Click **"Credentials"**

### Step 3: Edit OAuth Client
1. Find the OAuth 2.0 Client ID: `970999921203-rt2a8kl0ur2hkpsbq3loch6ask4bl8t4.apps.googleusercontent.com`
2. Click the **pencil/edit icon** next to it

### Step 4: Add Redirect URI
1. Scroll down to **"Authorized redirect URIs"**
2. Click **"+ ADD URI"**
3. Paste this exact URI:
   ```
   https://keklbpamlipeaehljcecbihpbielbdca.chromiumapp.org/
   ```
4. Click **"SAVE"**

### Step 5: Wait for Propagation
- Changes may take a few minutes to propagate
- You can test immediately, but if it still fails, wait 2-3 minutes

## ✅ Verification

After adding the redirect URI, test the OAuth flow:

1. **Reload the extension** in `chrome://extensions/`
2. **Click the extension icon**
3. **Click "Sign in with Google"**
4. **Complete the OAuth flow**
5. **Verify success notification appears**

## 🐛 Troubleshooting

If you still get errors:

### Check Extension ID
The extension ID might have changed. To verify:
1. Go to `chrome://extensions/`
2. Find "Job Tracker"
3. Copy the ID from the extension card
4. If different, update the redirect URI in Google Cloud Console

### Check OAuth Client Type
Make sure the OAuth client is configured as:
- **Application type**: Web application
- **Name**: Job Tracker (or similar)

### Check API Status
Ensure these APIs are enabled:
- Google Sheets API
- Google Identity API (if available)

## 📝 Current Configuration Status

✅ **Extension Code**: Correctly configured
✅ **Client ID**: Properly set in background.js
✅ **Redirect URI**: Dynamically generated using chrome.runtime.id
❌ **Google Cloud Console**: Missing redirect URI authorization

## 🎯 Expected Result

After fixing the redirect URI, the OAuth flow should:
1. ✅ Open Google OAuth popup
2. ✅ User grants permissions
3. ✅ Redirect to extension
4. ✅ Extract access token
5. ✅ Store token in Chrome storage
6. ✅ Show success notification
7. ✅ Enable Google Sheets integration

---

**The extension code is correct - you just need to add the redirect URI to Google Cloud Console! 🚀**
