'use client';

import { useState, useEffect } from 'react';
import Navigation from '../components/Navigation';
import Upload from '../components/Upload';
import Summary from '../components/Summary';
import DataView from '../components/DataView';
import { apiService } from '../lib/api';

export default function Home() {
  const [activeTab, setActiveTab] = useState('upload');
  const [summary, setSummary] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [initialUploadErrors, setInitialUploadErrors] = useState(null);
  const [error, setError] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [summaryData, recordsData] = await Promise.all([
        apiService.getSummary(),
        apiService.getAllRecords()
      ]);
      
      setSummary(summaryData || null);
      setRecords(recordsData || []);
      setInitialUploadErrors(null);
      
    } catch (error) {
      console.error('Error fetching data:', error);
      
      let errorMessage = 'Failed to load data';
      
      if (error.response) {
        if (error.response.status === 404) {
          errorMessage = 'No data found. Please upload a file first.';
        } else if (error.response.status >= 500) {
          errorMessage = 'Server error. Please try again later.';
        } else {
          errorMessage = `Error loading data (${error.response.status})`;
        }
      } else if (error.request) {
        errorMessage = 'Cannot connect to server. Please check your connection.';
      }
      
      setError(errorMessage);
      setSummary(null);
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab !== 'upload') {
      fetchData();
    }
  }, [activeTab]);

  const handleUploadSuccess = (uploadResult) => {
    try {
      setError(null);
      
      if (uploadResult && uploadResult.summary) {
        const errors = uploadResult.summary.Errors || uploadResult.summary.errors || [];
        if (errors.length > 0) {
          setInitialUploadErrors(errors);
        }
      }
      
      fetchData();
      setActiveTab('summary');
    } catch (error) {
      console.error('Error handling upload success:', error);
      setError('Error processing upload result');
    }
  };

  const handleRefresh = () => {
    fetchData();
  };

  return (
    <div>
      <Navigation activeTab={activeTab} setActiveTab={setActiveTab} />
      
      {error && (
        <div className="border p-2 mb-4 bg-red-50">
          Error: {error}
          <button onClick={() => setError(null)} className="ml-2 px-2 py-1 border text-sm">
            Dismiss
          </button>
        </div>
      )}
      
      {activeTab === 'upload' && (
        <Upload onUploadSuccess={handleUploadSuccess} />
      )}
      
      {activeTab === 'summary' && (
        <Summary 
          summary={summary} 
          loading={loading}
          initialUploadErrors={initialUploadErrors}
          onRefresh={handleRefresh}
          error={error}
        />
      )}
      
      {activeTab === 'data' && (
        <DataView 
          records={records}
          loading={loading}
          onRefresh={handleRefresh}
          error={error}
        />
      )}
    </div>
  );
}