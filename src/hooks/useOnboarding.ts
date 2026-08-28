import { useState, useEffect } from "react";
import { useUser } from "@clerk/clerk-react";

export function useOnboarding() {
  const { user } = useUser();
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingCompleted, setOnboardingCompleted] = useState(false);

  useEffect(() => {
    if (!user) return;

    // Check if onboarding has been completed
    const completed = localStorage.getItem('onboarding-completed');
    
    if (completed) {
      setOnboardingCompleted(true);
      setShowOnboarding(false);
    } else {
      // Show onboarding for new users after a short delay
      const timer = setTimeout(() => {
        setShowOnboarding(true);
      }, 1000);

      return () => clearTimeout(timer);
    }
  }, [user]);

  const completeOnboarding = () => {
    localStorage.setItem('onboarding-completed', 'true');
    setOnboardingCompleted(true);
    setShowOnboarding(false);
  };

  const skipOnboarding = () => {
    setShowOnboarding(false);
    // Don't mark as completed so it can show again later
  };

  const resetOnboarding = () => {
    localStorage.removeItem('onboarding-completed');
    localStorage.removeItem('onboarding-checklist-dismissed');
    setOnboardingCompleted(false);
    setShowOnboarding(true);
  };

  return {
    showOnboarding,
    onboardingCompleted,
    completeOnboarding,
    skipOnboarding,
    resetOnboarding,
  };
}
