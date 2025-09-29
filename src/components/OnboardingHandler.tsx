import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useMicrosoftAuth } from '@/contexts/MicrosoftAuthContext';
import { useAuth } from '@/contexts/AuthContext';
import { isReturningUser, autoDetectReturningUser } from '@/utils/onboardingState';

/**
 * AUTOMATIC ONBOARDING HANDLER
 * Redirects first-time users to onboarding and returning users to dashboard
 * Handles post-authentication routing logic
 * NOW SUPPORTS BOTH MICROSOFT AUTH AND BACKEND AUTH
 */

interface OnboardingHandlerProps {
  children: React.ReactNode;
}

export const OnboardingHandler: React.FC<OnboardingHandlerProps> = ({ children }) => {
  const microsoftAuth = useMicrosoftAuth();
  const backendAuth = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Determine which auth system is active and use its data
  const isAuthenticated = backendAuth.isAuthenticated || microsoftAuth.isAuthenticated;
  const isLoading = backendAuth.isLoading || microsoftAuth.isLoading;
  
  // Priority: Backend auth onboarding status over Microsoft auth
  // Enhanced logic to better detect existing users
  const isFirstTimeUser = backendAuth.isAuthenticated 
    ? !backendAuth.user?.preferences?.onboardingCompleted 
    : microsoftAuth.isFirstTimeUser;
  
  // Additional safety check - if user has any app data, treat as returning user
  const hasAppData = typeof window !== 'undefined' && (
    localStorage.getItem('api_key_validation_status') ||
    Object.keys(localStorage).some(key => 
      key.startsWith('user_api_keys_') || 
      key.includes('microsoft_auth') ||
      key.includes('session_')
    )
  );

  useEffect(() => {
    // Only handle routing if we're authenticated and not loading
    if (!isLoading && isAuthenticated) {
      const currentPath = location.pathname;
      
      // Auto-detect returning user if there's evidence of prior usage
      const autoDetected = autoDetectReturningUser();
      
      // Check if user should be treated as returning user
      const shouldTreatAsReturningUser = isReturningUser(isFirstTimeUser) || hasAppData || autoDetected;
      
      console.log('🔍 OnboardingHandler routing check:', {
        currentPath,
        isFirstTimeUser,
        hasAppData,
        autoDetected,
        shouldTreatAsReturningUser,
        isAuthenticated,
        isLoading,
        backendAuthActive: backendAuth.isAuthenticated,
        backendOnboardingCompleted: backendAuth.user?.preferences?.onboardingCompleted,
        microsoftAuthActive: microsoftAuth.isAuthenticated,
        microsoftIsFirstTime: microsoftAuth.isFirstTimeUser
      });
      
      // Don't redirect if already on the correct page
      if (!shouldTreatAsReturningUser && currentPath === '/onboarding') {
        console.log('✅ First-time user already on onboarding page');
        return;
      }
      
      if (shouldTreatAsReturningUser && (currentPath === '/main' || currentPath === '/dashboard' || currentPath.startsWith('/main/'))) {
        console.log('✅ Returning user already on main app');
        return;
      }
      
      // PREVENT returning users from accessing onboarding manually
      if (currentPath === '/onboarding' && shouldTreatAsReturningUser) {
        console.log('🚫 Returning user trying to access onboarding - redirecting to dashboard');
        navigate('/dashboard', { replace: true });
        return;
      }
      
      // Handle automatic redirects
      if (!shouldTreatAsReturningUser && currentPath !== '/onboarding') {
        console.log('🎯 First-time user detected, redirecting to onboarding');
        navigate('/onboarding', { replace: true });
      } else if (shouldTreatAsReturningUser && (currentPath === '/login' || currentPath === '/' || currentPath === '/onboarding')) {
        console.log('🎯 Returning user detected, redirecting to main app');
        navigate('/dashboard', { replace: true });
      }
    }
  }, [isAuthenticated, isFirstTimeUser, isLoading, location.pathname, navigate, hasAppData]);

  // If not authenticated, don't interfere with routing
  if (!isAuthenticated) {
    return <>{children}</>;
  }

  // If authenticated but still loading user state, show children
  if (isLoading) {
    return <>{children}</>;
  }

  // Normal authenticated flow
  return <>{children}</>;
};

export default OnboardingHandler;