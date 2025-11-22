'use client';

import { useState } from 'react';
import { apiService } from '../lib/api';

export default function Summary({ summary, loading, initialUploadErrors = null, onRefresh, error }) {
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(null);

  const handleDownloadReport = async () => {
    try {
      setDownloading(true);
      setDownloadError(null);
      
      const blob = await apiService.exportReport();
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      // Generate filename with timestamp
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
      link.download = `pricing-validation-report-${timestamp}.csv`;
      
      // Trigger download
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
    } catch (error) {
      console.error('Download error:', error);
      
      let errorMessage = 'Failed to download report';
      
      if (error.response) {
        if (error.response.status === 404) {
          errorMessage = 'No data available for report generation';
        } else if (error.response.status >= 500) {
          errorMessage = 'Server error generating report. Please try again later.';
        } else {
          errorMessage = `Download failed (${error.response.status})`;
        }
      } else if (error.request) {
        errorMessage = 'Network error. Please check your connection.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setDownloadError(errorMessage);
    } finally {
      setDownloading(false);
    }
  };
  if (loading) {
    return <div className="border p-4">Loading...</div>;
  }

  if (error) {
    return (
      <div className="border p-4">
        <p>Error: {error}</p>
        {onRefresh && (
          <button onClick={onRefresh} className="px-2 py-1 border mt-2">
            Retry
          </button>
        )}
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="border p-4">
        <h3>No Data</h3>
        <p>Upload a file to see summary</p>
        {onRefresh && (
          <button onClick={onRefresh} className="px-2 py-1 border mt-2">
            Refresh
          </button>
        )}
      </div>
    );
  }

  const validationRate = summary.total > 0 ? ((summary.valid / summary.total) * 100).toFixed(1) : 0;

  return (
    <div>
      <div className="flex justify-between mb-2">
        <h2>Summary</h2>
        <div className="flex gap-2">
          <button 
            onClick={handleDownloadReport}
            disabled={downloading || loading || !summary}
            className="px-2 py-1 border bg-blue-50 hover:bg-blue-100 disabled:bg-gray-200"
          >
            {downloading ? 'Downloading...' : 'Download Report'}
          </button>
          {onRefresh && (
            <button 
              onClick={onRefresh} 
              className="px-2 py-1 border"
              disabled={loading}
            >
              {loading ? 'Loading...' : 'Refresh'}
            </button>
          )}
        </div>
      </div>
      
      {downloadError && (
        <div className="border p-2 mb-2 bg-red-50">
          Error: {downloadError}
          <button onClick={() => setDownloadError(null)} className="ml-2 px-1 py-1 border text-sm">
            ×
          </button>
        </div>
      )}
      
      <div className="border p-4 mb-4">
        <p>Total: {summary.total}</p>
        <p>Valid: {summary.valid}</p>
        <p>Invalid: {summary.invalid}</p>
        <p>Success Rate: {validationRate}%</p>
      </div>

      {summary.invalidRows && summary.invalidRows.length > 0 && (
        <div className="border p-4 mb-4">
          <h3>Invalid Rows</h3>
          <p>{summary.invalidRows.join(', ')}</p>
        </div>
      )}

      {((initialUploadErrors && initialUploadErrors.length > 0) || (summary.errors && summary.errors.length > 0)) && (
        <div className="border p-4 mb-4">
          <h3>Errors</h3>
          <div className="max-h-48 overflow-y-auto">
            {(initialUploadErrors || summary.errors || []).map((error, index) => (
              <div key={index} className="mb-1 p-1 bg-gray-50">
                {error}
              </div>
            ))}
          </div>
          {initialUploadErrors && (
            <p className="text-sm mt-2">Initial upload errors. Refresh for current status.</p>
          )}
        </div>
      )}
    </div>
  );
}