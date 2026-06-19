import React, { useState } from 'react'
import { Toaster } from 'react-hot-toast'
import Sidebar from './components/Sidebar.jsx'
import Dashboard from './pages/Dashboard.jsx'
import SearchPage from './pages/SearchPage.jsx'
import EmailPage from './pages/EmailPage.jsx'
import CampaignPage from './pages/CampaignPage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'

export default function App() {
  const [activePage, setActivePage] = useState('dashboard')
  const [foundCompanies, setFoundCompanies] = useState([])
  const [campaignHistory, setCampaignHistory] = useState([])

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <Dashboard
          setActivePage={setActivePage}
          campaignHistory={campaignHistory}
          foundCompanies={foundCompanies}
        />
      case 'search':
        return <SearchPage
          setActivePage={setActivePage}
          foundCompanies={foundCompanies}
          setFoundCompanies={setFoundCompanies}
        />
      case 'email':
        return <EmailPage
          foundCompanies={foundCompanies}
          campaignHistory={campaignHistory}
          setCampaignHistory={setCampaignHistory}
        />
      case 'campaigns':
        return <CampaignPage campaignHistory={campaignHistory} />
      case 'settings':
        return <SettingsPage />
      default:
        return <Dashboard setActivePage={setActivePage} campaignHistory={campaignHistory} foundCompanies={foundCompanies} />
    }
  }

  return (
    <div className="flex h-screen bg-zyanix-dark overflow-hidden">
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#12121A',
            color: '#E2E8F0',
            border: '1px solid #7C3AED',
          },
        }}
      />
      <Sidebar activePage={activePage} setActivePage={setActivePage} />
      <main className="flex-1 overflow-y-auto">
        {renderPage()}
      </main>
    </div>
  )
}
