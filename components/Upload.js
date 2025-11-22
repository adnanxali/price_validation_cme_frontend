'use client';

import { useState } from 'react';
import { apiService } from '../lib/api';

export default function Upload({ onUploadSuccess }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState(null);

  const handleFileChange = (e) => {
    try {
      const selectedFile = e.target.files[0];

      if (!selectedFile) {
        setFile(null);
        setMessage(null);
        return;
      }

      // Check file size (max 10MB)
      if (selectedFile.size > 10 * 1024 * 1024) {
        setMessage({ type: 'error', text: 'File size must be less than 10MB.' });
        setFile(null);
        return;
      }

      // Check file type
      const isCSV = selectedFile.type === 'text/csv' || selectedFile.name.endsWith('.csv');
      const isJSON = selectedFile.type === 'application/json' || selectedFile.name.endsWith('.json');

      if (isCSV || isJSON) {
        setFile(selectedFile);
        setMessage(null);
      } else {
        setMessage({ type: 'error', text: 'Please select a valid CSV or JSON file.' });
        setFile(null);
      }
    } catch (error) {
      console.error('File selection error:', error);
      setMessage({ type: 'error', text: 'Error selecting file. Please try again.' });
      setFile(null);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setMessage({ type: 'error', text: 'Please select a file first.' });
      return;
    }

    try {
      setUploading(true);
      setMessage(null);

      let result;
      const isCSV = file.type === 'text/csv' || file.name.endsWith('.csv');
      const isJSON = file.type === 'application/json' || file.name.endsWith('.json');

      if (isCSV) {
        result = await apiService.uploadFile(file);
      } else if (isJSON) {
        try {
          const fileContent = await file.text();

          if (!fileContent.trim()) {
            throw new Error('File is empty');
          }

          const jsonData = JSON.parse(fileContent);

          if (!Array.isArray(jsonData)) {
            throw new Error('JSON must be an array of objects');
          }

          if (jsonData.length === 0) {
            throw new Error('JSON array is empty');
          }

          result = await apiService.validateJson(jsonData);
        } catch (parseError) {
          if (parseError instanceof SyntaxError) {
            throw new Error('Invalid JSON format: ' + parseError.message);
          }
          throw parseError;
        }
      } else {
        throw new Error('Unsupported file type');
      }

      if (!result || !result.summary) {
        throw new Error('Invalid response from server');
      }

      console.log('Upload result:', result);

      setMessage({
        type: 'success',
        text: `File uploaded successfully! Processed ${result.summary.total || 0} records.`
      });

      setFile(null);

      if (onUploadSuccess) {
        onUploadSuccess(result);
      }

    } catch (error) {
      console.error('Upload error:', error);

      let errorMessage = 'Failed to upload file. Please try again.';

      if (error.response) {
        // Server responded with error
        if (error.response.status === 400) {
          errorMessage = error.response.data?.message || 'Invalid file format or content';
        } else if (error.response.status === 413) {
          errorMessage = 'File too large';
        } else if (error.response.status === 500) {
          errorMessage = 'Server error. Please try again later.';
        } else {
          errorMessage = `Server error (${error.response.data.message})`;
        }
      } else if (error.request) {
        // Network error
        errorMessage = 'Network error. Please check your connection.';
      } else if (error.message) {
        // Custom error message
        errorMessage = error.message;
      }

      setMessage({
        type: 'error',
        text: errorMessage
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="border p-4">
      <h2 className="mb-2">Upload File</h2>

      <p className="mb-2">Upload CSV or JSON file with: instrument_guid, trade_date, price, exchange, product_type</p>

      {message && (
        <div className={`p-2 mb-2 border ${message.type === 'error' ? 'bg-red-50' : 'bg-green-50'}`}>
          {message.text}
        </div>
      )}

      <input
        type="file"
        accept=".csv,.json"
        onChange={handleFileChange}
        className="mb-2"
      />

      {file && (
        <div className="mb-2">
          <p>Selected: {file.name} ({(file.size / 1024).toFixed(1)} KB)</p>
        </div>
      )}

      <button
        onClick={handleUpload}
        disabled={!file || uploading}
        className="px-3 py-1 border bg-gray-100 disabled:bg-gray-200"
      >
        {uploading ? 'Uploading...' : 'Upload'}
      </button>
    </div>
  );
}