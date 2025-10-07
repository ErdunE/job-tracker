#!/bin/bash

echo "🧪 Job Tracker Extension Test Script"
echo "=================================="

echo ""
echo "📋 Checking extension structure..."

# Check if all required files exist
required_files=(
    "manifest.json"
    "src/background/background.js"
    "src/content/content.js"
    "src/ui/popup.html"
    "src/ui/popup.js"
    "src/ui/options.html"
    "src/ui/options.js"
)

all_files_exist=true
for file in "${required_files[@]}"; do
    if [ -f "$file" ]; then
        echo "✅ $file exists"
    else
        echo "❌ $file missing"
        all_files_exist=false
    fi
done

echo ""
echo "🔍 Checking manifest.json configuration..."

# Check if manifest has required fields
if grep -q '"type": "module"' manifest.json; then
    echo "✅ Service worker configured as module"
else
    echo "❌ Service worker not configured as module"
fi

if grep -q '"oauth2"' manifest.json; then
    echo "✅ OAuth2 configuration found"
else
    echo "❌ OAuth2 configuration missing"
fi

if grep -q '"content_scripts"' manifest.json; then
    echo "✅ Content scripts configured"
else
    echo "❌ Content scripts not configured"
fi

echo ""
echo "🔐 Checking OAuth2 configuration..."

if grep -q "970999921203-rt2a8kl0ur2hkpsbq3loch6ask4bl8t4.apps.googleusercontent.com" src/background/background.js; then
    echo "✅ OAuth2 Client ID configured in background script"
else
    echo "❌ OAuth2 Client ID not found in background script"
fi

if grep -q "chrome.identity.launchWebAuthFlow" src/background/background.js; then
    echo "✅ OAuth2 flow implementation found"
else
    echo "❌ OAuth2 flow implementation missing"
fi

echo ""
echo "📱 Testing Instructions:"
echo "========================"
echo ""
echo "1. Open Chrome and go to chrome://extensions/"
echo "2. Enable 'Developer mode' (toggle in top right)"
echo "3. Click 'Load unpacked' and select this folder: $(pwd)"
echo "4. Look for 'Job Tracker' extension in the list"
echo "5. Check if 'Service Worker' shows as 'active' (not 'inactive')"
echo "6. Click the Job Tracker extension icon"
echo "7. Click 'Sign in with Google' button"
echo "8. Verify that Google OAuth popup opens"
echo "9. Complete authentication and check for success notification"
echo ""
echo "🐛 Troubleshooting:"
echo "==================="
echo ""
echo "If Service Worker is inactive:"
echo "- Check the 'Errors' section in chrome://extensions/"
echo "- Click 'Service Worker' link to open console and check for errors"
echo ""
echo "If OAuth popup doesn't open:"
echo "- Check browser console for errors"
echo "- Verify the redirect URI in Google Cloud Console matches:"
echo "  https://[EXTENSION_ID].chromiumapp.org/"
echo ""
echo "If authentication fails:"
echo "- Check that Google Sheets API is enabled in GCP"
echo "- Verify OAuth client is configured for 'Web application'"
echo "- Check that redirect URI is properly configured"
echo ""

if [ "$all_files_exist" = true ]; then
    echo "🎉 All required files are present! Extension should load successfully."
    echo ""
    echo "💡 Next steps:"
    echo "1. Load the extension in Chrome"
    echo "2. Test the OAuth2 flow"
    echo "3. Configure a Google Sheet in Options"
    echo "4. Visit a LinkedIn job page to test job detection"
else
    echo "❌ Some required files are missing. Please check the file structure."
fi

echo ""
echo "Extension ready for testing! 🚀"
