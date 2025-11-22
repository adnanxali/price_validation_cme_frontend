'use client';

export default function Navigation({ activeTab, setActiveTab }) {
  const tabs = [
    { id: 'upload', label: 'Upload' },
    { id: 'summary', label: 'Summary' },
    { id: 'data', label: 'View Data' }
  ];

  return (
    <div className="mb-4">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => setActiveTab(tab.id)}
          className={`mr-2 px-2 py-1 border ${
            activeTab === tab.id ? 'bg-gray-200' : ''
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}