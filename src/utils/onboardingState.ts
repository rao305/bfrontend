/**
 * Onboarding State Management Utilities
 * Provides reliable utilities for managing user onboarding completion state
 */

const ONBOARDING_STORAGE_KEY = 'onboardingCompleted';

export interface OnboardingState {
  isCompleted: boolean;
  completedAt?: string;
  source: 'localStorage' | 'database' | 'memory';
}

/**
 * Get the current onboarding completion state from localStorage
 */
export function getOnboardingState(): OnboardingState {
  const completed = localStorage.getItem(ONBOARDING_STORAGE_KEY) === 'true';
  const completedAt = localStorage.getItem(`${ONBOARDING_STORAGE_KEY}_timestamp`);
  
  return {
    isCompleted: completed,
    completedAt: completedAt || undefined,
    source: 'localStorage'
  };
}

/**
 * Mark onboarding as completed with timestamp
 */
export function markOnboardingCompleted(): void {
  const timestamp = new Date().toISOString();
  localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
  localStorage.setItem(`${ONBOARDING_STORAGE_KEY}_timestamp`, timestamp);
  
  console.log('✅ Onboarding marked as completed locally', { timestamp });
}

/**
 * Clear onboarding completion state (for testing/development)
 */
export function clearOnboardingState(): void {
  localStorage.removeItem(ONBOARDING_STORAGE_KEY);
  localStorage.removeItem(`${ONBOARDING_STORAGE_KEY}_timestamp`);
  
  console.log('🧹 Onboarding state cleared');
}

/**
 * Check if user should be treated as returning user
 * Combines multiple sources of truth for onboarding completion
 */
export function isReturningUser(
  isFirstTimeUser: boolean,
  dbOnboardingCompleted?: boolean
): boolean {
  const localState = getOnboardingState();
  
  // Additional checks for existing user data that indicates prior usage
  const hasExistingUserData = checkForExistingUserData();
  
  // User is returning if:
  // 1. Database indicates onboarding completed, OR
  // 2. Local storage indicates onboarding completed, OR
  // 3. Auth context indicates not first time user, OR
  // 4. Has any existing user data from previous sessions
  const isReturning = 
    dbOnboardingCompleted === true ||
    localState.isCompleted ||
    !isFirstTimeUser ||
    hasExistingUserData;
  
  console.log('🔍 Returning user check:', {
    isFirstTimeUser,
    dbOnboardingCompleted,
    localOnboardingCompleted: localState.isCompleted,
    hasExistingUserData,
    isReturning,
    localCompletedAt: localState.completedAt
  });
  
  return isReturning;
}

/**
 * Check for any existing user data that indicates prior app usage
 */
function checkForExistingUserData(): boolean {
  try {
    // Check for API key validation status
    const apiKeyValidation = localStorage.getItem('api_key_validation_status');
    if (apiKeyValidation) {
      const validation = JSON.parse(apiKeyValidation);
      if (validation.openai || validation.gemini) {
        console.log('🔍 Found existing API key validation - treating as returning user');
        return true;
      }
    }
    
    // Check for any stored user API keys
    const userApiKeyEntries = Object.keys(localStorage).filter(key => 
      key.startsWith('user_api_keys_')
    );
    if (userApiKeyEntries.length > 0) {
      console.log('🔍 Found existing user API keys - treating as returning user');
      return true;
    }
    
    // Check for Microsoft auth data
    const microsoftAuthUser = localStorage.getItem('microsoft_auth_user');
    if (microsoftAuthUser) {
      console.log('🔍 Found existing Microsoft auth data - treating as returning user');
      return true;
    }
    
    // Check for session data
    const sessionKeys = Object.keys(localStorage).filter(key => 
      key.startsWith('session_') || key.includes('currentSession')
    );
    if (sessionKeys.length > 0) {
      console.log('🔍 Found existing session data - treating as returning user');
      return true;
    }
    
    // Check for transcript or academic data
    const academicKeys = Object.keys(localStorage).filter(key => 
      key.includes('transcript') || key.includes('academic') || key.includes('course')
    );
    if (academicKeys.length > 0) {
      console.log('🔍 Found existing academic data - treating as returning user');
      return true;
    }
    
    return false;
  } catch (error) {
    console.warn('Error checking existing user data:', error);
    return false;
  }
}

/**
 * Force user to be treated as returning user (dev utility)
 */
export function forceReturningUser(): void {
  markOnboardingCompleted();
  console.log('🔧 User forced to returning status');
}

/**
 * Auto-detect and mark as returning user if evidence of prior usage
 */
export function autoDetectReturningUser(): boolean {
  const hasExistingData = checkForExistingUserData();
  if (hasExistingData) {
    console.log('🔍 Auto-detected existing user data - marking as returning user');
    markOnboardingCompleted();
    return true;
  }
  return false;
}

/**
 * Development helper: Add to window for console debugging
 */
if (typeof window !== 'undefined' && import.meta.env.DEV) {
  (window as any).onboardingDebug = {
    getState: getOnboardingState,
    markCompleted: markOnboardingCompleted,
    clear: clearOnboardingState,
    isReturning: isReturningUser,
    forceReturning: forceReturningUser,
    autoDetect: autoDetectReturningUser,
    checkExistingData: checkForExistingUserData
  };
  
  console.log('🔧 Onboarding debug utilities available at window.onboardingDebug');
}