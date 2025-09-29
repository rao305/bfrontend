import React, { useState, useEffect } from "react";
import { 
  PageHeader, 
  Card, 
  Badge, 
  PurdueButton, 
  StatsGrid
} from "@/components/PurdueUI";
import { useAuth } from "@/contexts/AuthContext";
import { useMicrosoftAuth } from "@/contexts/MicrosoftAuthContext";
import { 
  User, 
  Bell, 
  Shield, 
  Download, 
  Settings as SettingsIcon,
  Bot,
  Star,
  Brain,
  Layers,
  CheckCircle
} from "lucide-react";

export default function Settings() {
  const { user, logout } = useAuth();
  const { user: msUser } = useMicrosoftAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [cliStatus, setCliStatus] = useState<'connected' | 'disconnected' | 'checking'>('checking');

  // Check CLI server status
  useEffect(() => {
    const checkCLIStatus = async () => {
      try {
        const response = await fetch('http://localhost:8001/health');
        if (response.ok) {
          setCliStatus('connected');
        } else {
          setCliStatus('disconnected');
        }
      } catch (error) {
        setCliStatus('disconnected');
      }
    };

    checkCLIStatus();
    const interval = setInterval(checkCLIStatus, 5000); // Check every 5 seconds
    return () => clearInterval(interval);
  }, []);

  const handleExportData = () => {
    console.log("Exporting user data");
    // Simple data export functionality
    const userData = {
      userId: user?.id,
      email: user?.email,
      name: user?.name,
      exportDate: new Date().toISOString()
    };
    
    const dataStr = JSON.stringify(userData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `boilerai-data-${user?.id || 'user'}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleLogout = () => {
    logout();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <PageHeader 
        title="Settings" 
        subtitle="Manage your account and preferences"
      />
      
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        
        {/* AI System Status */}
        <Card title="AI System Status" className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Bot className="h-5 w-5" />
              AI System Status
            </h3>
            <div className={`px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${
              cliStatus === 'connected' 
                ? 'bg-green-100 text-green-800' 
                : 'bg-red-100 text-red-800'
            }`}>
              <CheckCircle className="h-3 w-3" />
              {cliStatus === 'connected' ? 'Connected' : 'Disconnected'}
                </div>
              </div>
              
          <div className="text-sm text-gray-600 space-y-2">
            <p>
              <strong>AI Assistant:</strong> {cliStatus === 'connected' ? 'Ready' : 'Not Available'}
            </p>
            <p>
              <strong>Transcript Processing:</strong> {cliStatus === 'connected' ? 'Ready' : 'Not Available'}
            </p>
            <p>
              <strong>Academic Planning:</strong> {cliStatus === 'connected' ? 'Ready' : 'Not Available'}
            </p>
                </div>
                
          {cliStatus === 'disconnected' && (
            <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
              <p className="text-sm text-yellow-800">
                <strong>Note:</strong> To use AI features, make sure the CLI server is running in Terminal 1.
                The CLI server handles all API key management automatically.
              </p>
            </div>
          )}
          </Card>

        {/* User Information */}
        <Card title="Account Information" className="p-6">
          <h3 className="text-lg font-semibold flex items-center gap-2 mb-4">
            <User className="h-5 w-5" />
            Account Information
          </h3>
                
                <div className="space-y-3">
                    <div>
              <label className="text-sm font-medium text-gray-700">Name</label>
              <p className="text-sm text-gray-900">{user?.name || 'Not available'}</p>
                  </div>
                  
                    <div>
              <label className="text-sm font-medium text-gray-700">Email</label>
              <p className="text-sm text-gray-900">{user?.email || 'Not available'}</p>
                  </div>
                  
                    <div>
              <label className="text-sm font-medium text-gray-700">User ID</label>
              <p className="text-sm text-gray-900 font-mono">{user?.id || 'Not available'}</p>
                  </div>
                </div>
        </Card>

        {/* Features Status */}
        <Card title="Available Features" className="p-6">
          <h3 className="text-lg font-semibold flex items-center gap-2 mb-4">
            <Layers className="h-5 w-5" />
            Available Features
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <div>
                <p className="font-medium text-green-900">AI Assistant</p>
                <p className="text-sm text-green-700">Chat with AI for academic help</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
              <CheckCircle className="h-5 w-5 text-green-600" />
                  <div>
                <p className="font-medium text-green-900">Transcript Processing</p>
                <p className="text-sm text-green-700">Upload and analyze transcripts</p>
                </div>
        </div>

            <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <div>
                <p className="font-medium text-green-900">Academic Planning</p>
                <p className="text-sm text-green-700">Get course recommendations</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
              <CheckCircle className="h-5 w-5 text-green-600" />
                  <div>
                <p className="font-medium text-green-900">Knowledge Base</p>
                <p className="text-sm text-green-700">Access Purdue CS information</p>
                </div>
            </div>
            </div>
          </Card>

        {/* Actions */}
        <Card title="Account Actions" className="p-6">
          <h3 className="text-lg font-semibold flex items-center gap-2 mb-4">
            <Shield className="h-5 w-5" />
            Account Actions
          </h3>
          
          <div className="flex flex-col sm:flex-row gap-3">
            <PurdueButton
              onClick={handleExportData}
              variant="secondary"
              className="flex items-center gap-2"
            >
              <Download className="h-4 w-4" />
                Export My Data
              </PurdueButton>
            
              <PurdueButton 
              onClick={handleLogout}
              variant="primary"
              className="flex items-center gap-2 bg-red-600 hover:bg-red-700"
            >
              <User className="h-4 w-4" />
              Sign Out
              </PurdueButton>
            </div>
          </Card>

        {/* Instructions */}
        <Card title="How to Use AI Features" className="p-6 bg-blue-50 border-blue-200">
          <h3 className="text-lg font-semibold flex items-center gap-2 mb-4 text-blue-900">
            <Brain className="h-5 w-5" />
            How to Use AI Features
          </h3>
          
          <div className="text-sm text-blue-800 space-y-2">
            <p><strong>Step 1:</strong> Make sure the CLI server is running in Terminal 1</p>
            <p><strong>Step 2:</strong> Enter your API key when prompted in the CLI</p>
            <p><strong>Step 3:</strong> All AI features will be automatically available</p>
            <p><strong>Note:</strong> No need to enter API keys in the frontend - everything is handled by the CLI server!</p>
            </div>
          </Card>
      </div>
    </div>
  );
}