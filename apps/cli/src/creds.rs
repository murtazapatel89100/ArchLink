//! Credential storage: the OS keychain, or the config file when there is no keychain.

use anyhow::Result;

use crate::config::Config;

const SERVICE: &str = "dev.murtazapatel.archlink.cli";

fn keychain_disabled() -> bool {
    std::env::var_os("ARCHLINK_NO_KEYRING").is_some_and(|v| !v.is_empty() && v != "0")
}

fn entry(profile: &str) -> Option<keyring::Entry> {
    if keychain_disabled() {
        return None;
    }
    keyring::Entry::new(SERVICE, profile).ok()
}

/// Where a credential ended up.
pub enum Stored {
    Keychain,
    ConfigFile,
}

pub fn load(config: &Config, profile: &str) -> Option<String> {
    if let Some(e) = entry(profile)
        && let Ok(secret) = e.get_password()
    {
        return Some(secret);
    }
    config.profiles.get(profile).and_then(|p| p.token.clone())
}

pub fn store(config: &mut Config, profile: &str, secret: &str) -> Result<Stored> {
    if let Some(e) = entry(profile)
        && e.set_password(secret).is_ok()
    {
        if let Some(p) = config.profiles.get_mut(profile) {
            p.token = None;
        }
        return Ok(Stored::Keychain);
    }
    config.profiles.entry(profile.to_owned()).or_default().token = Some(secret.to_owned());
    Ok(Stored::ConfigFile)
}

pub fn forget(config: &mut Config, profile: &str) {
    if let Some(e) = entry(profile) {
        let _ = e.delete_credential();
    }
    if let Some(p) = config.profiles.get_mut(profile) {
        p.token = None;
    }
}
