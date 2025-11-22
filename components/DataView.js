'use client';

import { useState } from 'react';
import { apiService } from '../lib/api';

export default function DataView({ records, loading, onRefresh, error }) {
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [filter, setFilter] = useState('all');
  const [actionError, setActionError] = useState(null);

  const [downloading, setDownloading] = useState(false);

  const handleDownloadReport = async () => {
    try {
      setDownloading(true);
      setActionError(null);
      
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
      
      setActionError(errorMessage);
    } finally {
      setDownloading(false);
    }
  };

  const filteredRecords = records.filter(record => {
    if (filter === 'valid') return record.valid;
    if (filter === 'invalid') return !record.valid;
    return true;
  });

  const handleEdit = (record) => {
    setEditingId(record.id);
    setEditForm({
      instrumentGuid: record.instrumentGuid,
      tradeDate: record.tradeDate,
      price: record.price,
      exchange: record.exchange,
      productType: record.productType
    });
  };

  const handleSave = async (id) => {
    try {
      await apiService.updateRecord(id, editForm);
      setEditingId(null);
      onRefresh();
    } catch (error) {
      console.error('Update error:', error);
    }
  };

  const handleDelete = async (id) => {
    if (confirm('Are you sure you want to delete this record?')) {
      try {
        await apiService.deleteRecord(id);
        onRefresh();
      } catch (error) {
        console.error('Delete error:', error);
      }
    }
  };

  if (loading) {
    return <div className="border p-4">Loading data...</div>;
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

  return (
    <div>
      <div className="flex justify-between mb-2">
        <h2>Data Records</h2>
        <div className="flex gap-2">
          <select 
            value={filter} 
            onChange={(e) => setFilter(e.target.value)} 
            className="border"
            disabled={loading}
          >
            <option value="all">All</option>
            <option value="valid">Valid</option>
            <option value="invalid">Invalid</option>
          </select>
          <button 
            onClick={handleDownloadReport}
            disabled={downloading || loading || !records.length}
            className="px-2 py-1 border bg-blue-50 hover:bg-blue-100 disabled:bg-gray-200"
          >
            {downloading ? 'Downloading...' : 'Download Report'}
          </button>
          <button 
            onClick={onRefresh} 
            className="px-2 py-1 border"
            disabled={loading}
          >
            {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>
      </div>
      
      {actionError && (
        <div className="border p-2 mb-2 bg-red-50">
          Error: {actionError}
          <button onClick={() => setActionError(null)} className="ml-2 px-1 py-1 border text-sm">
            ×
          </button>
        </div>
      )}

      <div className="border">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-100">
              <th className="border p-2 text-left">Row</th>
              <th className="border p-2 text-left">GUID</th>
              <th className="border p-2 text-left">Date</th>
              <th className="border p-2 text-left">Price</th>
              <th className="border p-2 text-left">Exchange</th>
              <th className="border p-2 text-left">Type</th>
              <th className="border p-2 text-left">Status</th>
              <th className="border p-2 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredRecords.map((record) => (
              <tr key={record.id}>
                <td className="border p-2">{record.rowNumber}</td>
                <td className="border p-2">
                  {editingId === record.id ? (
                    <input
                      type="text"
                      value={editForm.instrumentGuid}
                      onChange={(e) => setEditForm({...editForm, instrumentGuid: e.target.value})}
                      className="border w-full"
                    />
                  ) : (
                    record.instrumentGuid
                  )}
                </td>
                <td className="border p-2">
                  {editingId === record.id ? (
                    <input
                      type="date"
                      value={editForm.tradeDate}
                      onChange={(e) => setEditForm({...editForm, tradeDate: e.target.value})}
                      className="border w-full"
                    />
                  ) : (
                    record.tradeDate
                  )}
                </td>
                <td className="border p-2">
                  {editingId === record.id ? (
                    <input
                      type="number"
                      step="0.01"
                      value={editForm.price}
                      onChange={(e) => setEditForm({...editForm, price: e.target.value})}
                      className="border w-full"
                    />
                  ) : (
                    record.price
                  )}
                </td>
                <td className="border p-2">
                  {editingId === record.id ? (
                    <select
                      value={editForm.exchange}
                      onChange={(e) => setEditForm({...editForm, exchange: e.target.value})}
                      className="border w-full"
                    >
                      <option value="">Select</option>
                      <option value="CME">CME</option>
                      <option value="NYMEX">NYMEX</option>
                      <option value="CBOT">CBOT</option>
                      <option value="COMEX">COMEX</option>
                    </select>
                  ) : (
                    record.exchange
                  )}
                </td>
                <td className="border p-2">
                  {editingId === record.id ? (
                    <select
                      value={editForm.productType}
                      onChange={(e) => setEditForm({...editForm, productType: e.target.value})}
                      className="border w-full"
                    >
                      <option value="">Select</option>
                      <option value="FUT">FUT</option>
                      <option value="OPT">OPT</option>
                    </select>
                  ) : (
                    record.productType
                  )}
                </td>
                <td className="border p-2">
                  {record.valid ? 'Valid' : 'Invalid'}
                  {!record.valid && record.errors && (
                    <div className="text-sm">{record.errors}</div>
                  )}
                </td>
                <td className="border p-2">
                  {editingId === record.id ? (
                    <>
                      <button onClick={() => handleSave(record.id)} className="px-1 py-1 border mr-1">Save</button>
                      <button onClick={() => setEditingId(null)} className="px-1 py-1 border">Cancel</button>
                    </>
                  ) : (
                    <>
                      <button onClick={() => handleEdit(record)} className="px-1 py-1 border mr-1">Edit</button>
                      <button onClick={() => handleDelete(record.id)} className="px-1 py-1 border">Delete</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredRecords.length === 0 && (
        <div className="border p-4 mt-4">No records found.</div>
      )}
    </div>
  );
}