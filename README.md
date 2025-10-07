# 📋 Job Tracker Chrome Extension

A powerful Chrome extension that automatically detects job postings on popular job sites and allows you to save job information directly to your Google Sheet with one click.

## ✨ Features

- **Automatic Job Detection**: Detects job postings on LinkedIn, Lever, Greenhouse, Workday, and Indeed
- **Smart Data Extraction**: Automatically extracts company name, job title, location, and job ID
- **Google Sheets Integration**: Saves job data directly to your personal Google Sheet
- **Floating Panel Interface**: Clean, non-intrusive panel that appears on job pages
- **Manual Override**: Edit any field before saving
- **Authentication**: Secure Google OAuth integration
- **Site Customization**: Enable/disable tracking for specific job sites

## 🚀 Quick Start

### 1. Install the Extension

1. Download or clone this repository
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked" and select the `JobTracker` folder
5. The Job Tracker extension should now appear in your extensions

### 2. Get Your Extension ID

1. Go to `chrome://extensions/`
2. Find "Job Tracker" and click "Details"
3. Copy the Extension ID (looks like: `abcdefghijklmnopqrstuvwxyz123456`)

### 3. Set Up Google OAuth

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Google Sheets API
4. Go to "Credentials" → "Create Credentials" → "OAuth 2.0 Client IDs"
5. Choose "Web application"
6. Add this redirect URI: `https://YOUR_EXTENSION_ID.chromiumapp.org/`
   - Replace `YOUR_EXTENSION_ID` with your actual extension ID
7. Copy the Client ID

### 4. Configure the Extension

1. Open `src/lib/auth.js`
2. Replace `YOUR_GOOGLE_OAUTH_CLIENT_ID` with your actual Client ID
3. Save the file

### 5. Set Up Your Google Sheet

1. Create a new Google Sheet
2. Set up the following headers in row 1:
   ```
   # | Company Name | Location | Job Title | Job ID | Job Link | Application Date
   ```
3. In cell A2, add this formula:
   ```
   =ARRAYFORMULA(IF(ROW(A2:A)=2,"#",ROW(A2:A)-1))
   ```
   This will automatically generate row numbers in the first column.

### 6. Configure the Extension

1. Click the Job Tracker extension icon
2. Click "Settings"
3. Paste your Google Sheet URL
4. Click "Test Connection" to verify
5. Sign in to Google when prompted
6. Save your settings

## 📖 How to Use

### Automatic Mode (Recommended)

1. Visit any job posting on supported sites
2. The Job Tracker panel will automatically appear
3. Review and edit the extracted information
4. Click "Save to Sheet" to add the job to your spreadsheet

### Manual Mode

1. Click the Job Tracker extension icon
2. Click "Detect Job" to manually detect jobs on the current page
3. Review the detected information
4. Click "Save to Sheet" to save

### Supported Job Sites

- **LinkedIn Jobs** (`linkedin.com/jobs/`)
- **Lever** (`lever.co`)
- **Greenhouse** (`greenhouse.io`)
- **Workday** (`myworkdayjobs.com`)
- **Indeed** (`indeed.com`)

## ⚙️ Configuration

### Settings Page

Access the settings page by:
- Clicking the extension icon → "Settings"
- Right-clicking the extension icon → "Options"

### Available Settings

- **Google Sheet URL**: Your Google Sheet URL for saving jobs
- **Sheet Name**: Name of the sheet within your spreadsheet (default: "Sheet1")
- **Auto-open Panel**: Automatically show panel on job pages
- **Site Settings**: Enable/disable tracking for specific job sites

### Authentication

The extension uses Google OAuth for secure access to your Google Sheets. You'll need to:

1. Sign in to your Google account
2. Grant permission to access your Google Sheets
3. The extension will automatically handle token refresh

## 🔧 Development

### Project Structure

```
job-tracker-extension/
├── src/
│   ├── background/
│   │   └── background.js          # Service worker
│   ├── content/
│   │   ├── content.js            # Content script
│   │   └── styles.css            # Content script styles
│   ├── ui/
│   │   ├── injected-panel.html   # Floating panel HTML
│   │   ├── injected-panel.css    # Panel styles
│   │   ├── injected-panel.js     # Panel logic
│   │   ├── popup.html            # Extension popup
│   │   ├── popup.css             # Popup styles
│   │   ├── popup.js              # Popup logic
│   │   ├── options.html          # Settings page
│   │   ├── options.css           # Settings styles
│   │   └── options.js             # Settings logic
│   ├── lib/
│   │   ├── auth.js               # Google OAuth
│   │   ├── sheets.js             # Google Sheets API
│   │   ├── storage.js             # Chrome storage
│   │   ├── detectors.js           # Job site detection
│   │   └── utils.js               # Utility functions
│   └── manifest.json              # Extension manifest
├── assets/
│   ├── icon16.png                # Extension icons
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

### Key Components

- **Background Script**: Handles OAuth, Google Sheets API calls, and message routing
- **Content Script**: Detects job pages and injects the floating panel
- **Floating Panel**: Shadow DOM isolated interface for job data entry
- **Popup**: Quick access to extension features and status
- **Options Page**: Full settings configuration interface

### Adding New Job Sites

To add support for a new job site:

1. Open `src/lib/detectors.js`
2. Add a new detection function following the existing pattern
3. Update the main `detectJob()` function to route to your new detector
4. Add the site to the manifest permissions
5. Update the options page to include the new site

Example:
```javascript
function detectNewSiteJob(window) {
  // Your detection logic here
  return {
    isJob: true,
    data: {
      companyName: 'Company',
      location: 'Location', 
      jobTitle: 'Job Title',
      jobId: 'ID',
      jobLink: window.location.href
    }
  };
}
```

## 🐛 Troubleshooting

### Common Issues

**"Authentication failed"**
- Make sure you've set up the OAuth client ID correctly
- Check that the redirect URI matches your extension ID
- Try signing out and signing back in

**"Save failed"**
- Verify your Google Sheet URL is correct
- Make sure you have edit permissions on the sheet
- Check that the sheet name is correct (default: "Sheet1")

**"Panel not appearing"**
- Check that the site is enabled in settings
- Make sure you're on a supported job site
- Try refreshing the page

**"No job detected"**
- The page might not be a job posting
- Try the manual "Detect Job" button
- Some job sites may have different page structures

### Debug Mode

Enable debug logging:

1. Open Chrome DevTools (F12)
2. Go to the Console tab
3. Look for messages starting with `[JobTracker Debug]`

### Reset Extension

To reset all settings:

1. Go to the Options page
2. Click "Reset to Defaults"
3. Or manually clear Chrome storage for the extension

## 📝 Data Format

Jobs are saved to your Google Sheet with the following columns:

| Column | Description | Example |
|--------|-------------|---------|
| # | Auto-generated row number | 1, 2, 3... |
| Company Name | Company name | "Google" |
| Location | Job location | "San Francisco, CA" |
| Job Title | Job title | "Software Engineer" |
| Job ID | Job posting ID | "12345" |
| Job Link | URL to job posting | "https://..." |
| Application Date | Date applied | "2024-01-15" |

## 🔒 Privacy & Security

- **Local Storage**: All settings are stored locally in your browser
- **Google OAuth**: Secure authentication handled by Google
- **No Data Collection**: The extension doesn't collect or transmit any personal data
- **Your Data**: Job data is only saved to your own Google Sheets

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

- **Issues**: Report bugs and request features on GitHub
- **Documentation**: Check this README and the in-app help
- **Community**: Join discussions in the GitHub repository

## 🎯 Roadmap

- [ ] Support for more job sites (Ashby, SmartRecruiters, BambooHR)
- [ ] Bulk job import/export
- [ ] Job application status tracking
- [ ] Custom field mapping
- [ ] Integration with other productivity tools
- [ ] Mobile app companion

---

**Made with ❤️ for job seekers everywhere**
