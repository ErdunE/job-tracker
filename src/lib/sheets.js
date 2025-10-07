/**
 * Google Sheets API integration module
 * Handles appending job data to Google Sheets
 */

import { getValidToken } from './auth.js';

/**
 * Appends a row of job data to the specified Google Sheet
 * @param {Object} params - Parameters for the append operation
 * @param {string} params.spreadsheetId - Google Sheets spreadsheet ID
 * @param {string} params.sheetName - Name of the sheet to append to
 * @param {Array<string>} params.values - Array of values to append [company, location, jobTitle, jobId, jobLink, applicationDate]
 * @returns {Promise<void>}
 */
export async function appendRow({ spreadsheetId, sheetName, values }) {
  try {
    const token = await getValidToken();
    const range = `${sheetName}!A:G`;
    
    console.log(`Appending row to ${spreadsheetId}, range: ${range}`);
    console.log('Values:', values);
    
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED`;
    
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
      console.error('Sheets API error:', response.status, errorText);
      
      if (response.status === 401 || response.status === 403) {
        throw new Error('Authentication failed. Please sign in again.');
      } else if (response.status === 400) {
        throw new Error('Invalid request. Please check your sheet configuration.');
      } else {
        throw new Error(`Sheets API error: ${response.status} ${errorText}`);
      }
    }
    
    const result = await response.json();
    console.log('Row appended successfully:', result);
    
  } catch (error) {
    console.error('Failed to append row:', error);
    throw error;
  }
}

/**
 * Pings a Google Sheet to verify access and configuration
 * @param {Object} params - Parameters for the ping operation
 * @param {string} params.spreadsheetId - Google Sheets spreadsheet ID
 * @param {string} params.sheetName - Name of the sheet to test
 * @returns {Promise<boolean>} - True if ping successful, false otherwise
 */
export async function pingSheet({ spreadsheetId, sheetName }) {
  try {
    const token = await getValidToken();
    const range = `${sheetName}!A1`;
    
    console.log(`Pinging sheet ${spreadsheetId}, range: ${range}`);
    
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      console.error('Sheet ping failed:', response.status, await response.text());
      return false;
    }
    
    console.log('Sheet ping successful');
    return true;
    
  } catch (error) {
    console.error('Failed to ping sheet:', error);
    return false;
  }
}

/**
 * Gets sheet metadata to verify it exists and is accessible
 * @param {string} spreadsheetId - Google Sheets spreadsheet ID
 * @returns {Promise<{title: string, sheets: Array<{title: string, sheetId: number}>}>}
 */
export async function getSheetMetadata(spreadsheetId) {
  try {
    const token = await getValidToken();
    
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to get sheet metadata: ${response.status} ${errorText}`);
    }
    
    const data = await response.json();
    return {
      title: data.properties.title,
      sheets: data.sheets.map(sheet => ({
        title: sheet.properties.title,
        sheetId: sheet.properties.sheetId
      }))
    };
    
  } catch (error) {
    console.error('Failed to get sheet metadata:', error);
    throw error;
  }
}
