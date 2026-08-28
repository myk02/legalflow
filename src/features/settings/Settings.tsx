/**
 * Settings - Main export for settings management
 * Re-exports the new SettingsPage component
 */

import SettingsPage from "./SettingsPage";

const Settings = () => {
  return <SettingsPage />;
};

export default Settings;

// Also export SettingsPage directly
export { default as SettingsPage } from "./SettingsPage";
