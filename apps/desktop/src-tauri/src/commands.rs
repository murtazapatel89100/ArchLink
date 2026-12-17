//! Tauri commands: the desktop UI's only door to the network. All HTTP goes through
//! `archlink-core` here in Rust, so credentials never reach the webview (ADR-0006).

use std::time::Duration;

use archlink_core::oauth::{self, Loopback, Pkce};
use archlink_core::{
    AuthInfo, Client, Features, Health, Link, LinkCreate, LinkPage, LinkStats, ListParams,
    StatsOverview, Token, TokenCreate, TokenCreated, User,
};
use serde::{Deserialize, Serialize};
use serde_json::json;
use tauri::{AppHandle, Runtime};
use tauri_plugin_opener::OpenerExt;
use tauri_plugin_store::StoreExt;

/// Keychain service for desktop credentials (account = profile id).
pub const KEYCHAIN_SERVICE: &str = "dev.murtazapatel.archlink";
const STORE_FILE: &str = "profiles.json";
const LOGIN_TIMEOUT: Duration = Duration::from_secs(300);

// --- errors ------------------------------------------------------------------------------------

/// Error shape the frontend receives: mirrors the API's `{detail, code}` plus the HTTP status.
#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct CmdError {
    pub status: Option<u16>,
    pub code: String,
    pub detail: String,
}

impl CmdError {
    pub fn new(code: &str, detail: impl Into<String>) -> Self {
        Self {
            status: None,
            code: code.to_owned(),
            detail: detail.into(),
        }
    }
}

impl From<archlink_core::Error> for CmdError {
    fn from(err: archlink_core::Error) -> Self {
        match err {
            archlink_core::Error::Api(e) => Self {
                status: Some(e.status),
                code: e.code,
                detail: e.detail,
            },
            archlink_core::Error::Http(e) => {
                Self::new("network_error", format!("Could not reach the server: {e}"))
            }
            archlink_core::Error::InvalidUrl(e) => {
                Self::new("invalid_url", format!("Invalid server URL: {e}"))
            }
            other => Self::new("error", other.to_string()),
        }
    }
}

type CmdResult<T> = Result<T, CmdError>;

// --- profiles (pure logic, unit-tested) --------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct Profile {
    pub id: String,
    pub name: String,
    pub base_url: String,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq, Eq)]
pub struct Profiles {
    pub profiles: Vec<Profile>,
    pub active: Option<String>,
}

impl Profiles {
    /// Insert or replace by id. The first profile becomes active.
    pub fn upsert(&mut self, profile: Profile) {
        match self.profiles.iter_mut().find(|p| p.id == profile.id) {
            Some(existing) => *existing = profile,
            None => {
                if self.active.is_none() {
                    self.active = Some(profile.id.clone());
                }
                self.profiles.push(profile);
            }
        }
    }

    /// Remove by id; if it was active, the first remaining profile becomes active.
    pub fn remove(&mut self, id: &str) -> bool {
        let before = self.profiles.len();
        self.profiles.retain(|p| p.id != id);
        if self.active.as_deref() == Some(id) {
            self.active = self.profiles.first().map(|p| p.id.clone());
        }
        self.profiles.len() != before
    }

    pub fn set_active(&mut self, id: &str) -> bool {
        if self.profiles.iter().any(|p| p.id == id) {
            self.active = Some(id.to_owned());
            true
        } else {
            false
        }
    }

    pub fn get(&self, id: &str) -> Option<&Profile> {
        self.profiles.iter().find(|p| p.id == id)
    }

    pub fn active_profile(&self) -> Option<&Profile> {
        self.active.as_deref().and_then(|id| self.get(id))
    }
}

/// Validate and normalize a server URL (no trailing slash).
pub fn normalize_base_url(url: &str) -> CmdResult<String> {
    let client = Client::new(url)?;
    Ok(client.base_url().as_str().trim_end_matches('/').to_owned())
}

// --- storage -----------------------------------------------------------------------------------

fn load_profiles<R: Runtime>(app: &AppHandle<R>) -> CmdResult<Profiles> {
    let store = app
        .store(STORE_FILE)
        .map_err(|e| CmdError::new("store_error", e.to_string()))?;
    Ok(store
        .get("state")
        .and_then(|v| serde_json::from_value(v).ok())
        .unwrap_or_default())
}

fn save_profiles<R: Runtime>(app: &AppHandle<R>, profiles: &Profiles) -> CmdResult<()> {
    let store = app
        .store(STORE_FILE)
        .map_err(|e| CmdError::new("store_error", e.to_string()))?;
    store.set("state", json!(profiles));
    store
        .save()
        .map_err(|e| CmdError::new("store_error", e.to_string()))
}

fn keychain(profile_id: &str) -> CmdResult<keyring::Entry> {
    keyring::Entry::new(KEYCHAIN_SERVICE, profile_id)
        .map_err(|e| CmdError::new("keychain_error", format!("OS keychain unavailable: {e}")))
}

fn credential(profile_id: &str) -> Option<String> {
    keychain(profile_id)
        .ok()
        .and_then(|e| e.get_password().ok())
}

fn store_credential(profile_id: &str, secret: &str) -> CmdResult<()> {
    keychain(profile_id)?.set_password(secret).map_err(|e| {
        CmdError::new(
            "keychain_error",
            format!("Could not save to the OS keychain: {e}"),
        )
    })
}

fn active<R: Runtime>(app: &AppHandle<R>) -> CmdResult<Profile> {
    load_profiles(app)?
        .active_profile()
        .cloned()
        .ok_or_else(|| CmdError::new("no_profile", "Add a server first"))
}

fn profile_by_id<R: Runtime>(app: &AppHandle<R>, id: &str) -> CmdResult<Profile> {
    load_profiles(app)?
        .get(id)
        .cloned()
        .ok_or_else(|| CmdError::new("no_profile", "Unknown server profile"))
}

/// Client for the active profile, with its stored credential.
fn authed<R: Runtime>(app: &AppHandle<R>) -> CmdResult<Client> {
    let profile = active(app)?;
    let secret = credential(&profile.id).ok_or_else(|| CmdError {
        status: Some(401),
        code: "unauthorized".into(),
        detail: "Not signed in".into(),
    })?;
    Ok(Client::new(&profile.base_url)?.with_credential(secret))
}

fn public<R: Runtime>(app: &AppHandle<R>) -> CmdResult<Client> {
    Ok(Client::new(&active(app)?.base_url)?)
}

fn hostname() -> String {
    std::env::var("HOSTNAME")
        .ok()
        .or_else(|| std::fs::read_to_string("/etc/hostname").ok())
        .or_else(|| std::env::var("COMPUTERNAME").ok())
        .map(|h| h.trim().to_owned())
        .filter(|h| !h.is_empty())
        .unwrap_or_else(|| "this computer".into())
}

// --- profile commands --------------------------------------------------------------------------

#[tauri::command]
pub fn list_profiles<R: Runtime>(app: AppHandle<R>) -> CmdResult<Profiles> {
    load_profiles(&app)
}

#[tauri::command]
pub fn save_profile<R: Runtime>(app: AppHandle<R>, profile: Profile) -> CmdResult<Profiles> {
    let profile = Profile {
        base_url: normalize_base_url(&profile.base_url)?,
        ..profile
    };
    let mut profiles = load_profiles(&app)?;
    profiles.upsert(profile);
    save_profiles(&app, &profiles)?;
    Ok(profiles)
}

#[tauri::command]
pub fn delete_profile<R: Runtime>(app: AppHandle<R>, id: String) -> CmdResult<Profiles> {
    let mut profiles = load_profiles(&app)?;
    profiles.remove(&id);
    if let Ok(entry) = keychain(&id) {
        let _ = entry.delete_credential();
    }
    save_profiles(&app, &profiles)?;
    Ok(profiles)
}

#[tauri::command]
pub fn set_active_profile<R: Runtime>(app: AppHandle<R>, id: String) -> CmdResult<Profiles> {
    let mut profiles = load_profiles(&app)?;
    if !profiles.set_active(&id) {
        return Err(CmdError::new("no_profile", "Unknown server profile"));
    }
    save_profiles(&app, &profiles)?;
    Ok(profiles)
}

// --- auth commands -----------------------------------------------------------------------------

#[tauri::command]
pub async fn auth_features<R: Runtime>(app: AppHandle<R>) -> CmdResult<Features> {
    Ok(public(&app)?.features().await?)
}

#[tauri::command]
pub async fn health<R: Runtime>(
    app: AppHandle<R>,
    profile_id: Option<String>,
) -> CmdResult<Health> {
    let profile = match profile_id {
        Some(id) => profile_by_id(&app, &id)?,
        None => active(&app)?,
    };
    Ok(Client::new(&profile.base_url)?.health().await?)
}

#[tauri::command]
pub async fn login_token<R: Runtime>(
    app: AppHandle<R>,
    profile_id: String,
    token: String,
) -> CmdResult<AuthInfo> {
    let profile = profile_by_id(&app, &profile_id)?;
    let token = token.trim().to_owned();
    let me = Client::new(&profile.base_url)?
        .with_credential(token.clone())
        .me()
        .await?;
    store_credential(&profile.id, &token)?;
    Ok(me)
}

#[tauri::command]
pub async fn login_google<R: Runtime>(
    app: AppHandle<R>,
    profile_id: String,
) -> CmdResult<AuthInfo> {
    let profile = profile_by_id(&app, &profile_id)?;
    let client = Client::new(&profile.base_url)?;
    let features = client.features().await?;
    if !features.google && !features.dev_login {
        return Err(CmdError::new(
            "google_auth_disabled",
            "This server doesn't offer Google sign-in",
        ));
    }
    let provider = if features.google { None } else { Some("dev") };

    let pkce = Pkce::new();
    let state = oauth::random_token(16);
    let loopback = Loopback::bind().await?;
    let url = oauth::authorize_url(
        client.base_url(),
        &loopback.redirect_uri,
        &pkce,
        &state,
        provider,
    )?;
    app.opener()
        .open_url(url.as_str(), None::<&str>)
        .map_err(|e| CmdError::new("open_failed", format!("Couldn't open the browser: {e}")))?;

    let code = loopback.wait_for_code(&state, LOGIN_TIMEOUT).await?;
    let client_name = format!("ArchLink desktop on {}", hostname());
    let session = client
        .exchange_code(&code, &pkce.verifier, &client_name)
        .await?;
    store_credential(&profile.id, &session.token)?;
    Ok(client.with_credential(session.token).me().await?)
}

#[tauri::command]
pub async fn logout<R: Runtime>(app: AppHandle<R>) -> CmdResult<()> {
    let profile = active(&app)?;
    if let Some(secret) = credential(&profile.id)
        && secret.starts_with("als_")
    {
        // Best effort: revoke the session server-side.
        let _ = Client::new(&profile.base_url)?
            .with_credential(secret)
            .logout()
            .await;
    }
    if let Ok(entry) = keychain(&profile.id) {
        let _ = entry.delete_credential();
    }
    Ok(())
}

#[tauri::command]
pub async fn whoami<R: Runtime>(app: AppHandle<R>) -> CmdResult<AuthInfo> {
    Ok(authed(&app)?.me().await?)
}

#[tauri::command]
pub async fn delete_account<R: Runtime>(app: AppHandle<R>) -> CmdResult<()> {
    let profile = active(&app)?;
    authed(&app)?.delete_account().await?;
    if let Ok(entry) = keychain(&profile.id) {
        let _ = entry.delete_credential();
    }
    Ok(())
}

// --- data commands -----------------------------------------------------------------------------

#[derive(Debug, Clone, Default, Deserialize)]
pub struct ListLinksArgs {
    pub page: Option<u32>,
    pub size: Option<u32>,
    pub q: Option<String>,
    pub include_expired: Option<bool>,
}

#[tauri::command]
pub async fn list_links<R: Runtime>(
    app: AppHandle<R>,
    args: Option<ListLinksArgs>,
) -> CmdResult<LinkPage> {
    let a = args.unwrap_or_default();
    let params = ListParams {
        page: a.page,
        size: a.size.or(Some(100)),
        q: a.q,
        include_expired: a.include_expired,
        owner: None,
        include_sparkline: Some(true),
    };
    Ok(authed(&app)?.list_links(&params).await?)
}

#[tauri::command]
pub async fn get_link<R: Runtime>(app: AppHandle<R>, code: String) -> CmdResult<Link> {
    Ok(authed(&app)?.get_link(&code).await?)
}

#[derive(Debug, Clone, Deserialize)]
pub struct CreateLinkArgs {
    pub url: String,
    pub alias: Option<String>,
    pub expires_at: Option<String>,
}

#[tauri::command]
pub async fn create_link<R: Runtime>(app: AppHandle<R>, args: CreateLinkArgs) -> CmdResult<Link> {
    let expires_at = args
        .expires_at
        .filter(|s| !s.is_empty())
        .map(|s| {
            chrono::DateTime::parse_from_rfc3339(&s)
                .map(|d| d.with_timezone(&chrono::Utc))
                .map_err(|e| CmdError::new("validation_error", format!("Invalid expiry: {e}")))
        })
        .transpose()?;
    let body = LinkCreate {
        url: args.url,
        alias: args.alias.filter(|a| !a.is_empty()),
        expires_at,
    };
    Ok(authed(&app)?.create_link(&body).await?)
}

#[tauri::command]
pub async fn delete_link<R: Runtime>(app: AppHandle<R>, code: String) -> CmdResult<()> {
    Ok(authed(&app)?.delete_link(&code).await?)
}

#[tauri::command]
pub async fn get_stats<R: Runtime>(
    app: AppHandle<R>,
    code: String,
    days: u32,
) -> CmdResult<LinkStats> {
    Ok(authed(&app)?.stats(&code, days.clamp(1, 365)).await?)
}

#[tauri::command]
pub async fn get_overview<R: Runtime>(app: AppHandle<R>, days: u32) -> CmdResult<StatsOverview> {
    Ok(authed(&app)?.overview(days.clamp(1, 365)).await?)
}

#[tauri::command]
pub async fn list_tokens<R: Runtime>(app: AppHandle<R>) -> CmdResult<Vec<Token>> {
    Ok(authed(&app)?.list_tokens().await?)
}

#[derive(Debug, Clone, Deserialize)]
pub struct CreateTokenArgs {
    pub name: String,
    pub scopes: Vec<String>,
    pub expires_at: Option<String>,
}

#[tauri::command]
pub async fn create_token<R: Runtime>(
    app: AppHandle<R>,
    args: CreateTokenArgs,
) -> CmdResult<TokenCreated> {
    let expires_at = args
        .expires_at
        .filter(|s| !s.is_empty())
        .map(|s| {
            chrono::DateTime::parse_from_rfc3339(&s)
                .map(|d| d.with_timezone(&chrono::Utc))
                .map_err(|e| CmdError::new("validation_error", format!("Invalid expiry: {e}")))
        })
        .transpose()?;
    let body = TokenCreate {
        name: args.name,
        scopes: args.scopes,
        expires_at,
    };
    Ok(authed(&app)?.create_token(&body).await?)
}

#[tauri::command]
pub async fn revoke_token<R: Runtime>(app: AppHandle<R>, id: String) -> CmdResult<()> {
    Ok(authed(&app)?.revoke_token(&id).await?)
}

#[tauri::command]
pub async fn list_users<R: Runtime>(app: AppHandle<R>) -> CmdResult<Vec<User>> {
    Ok(authed(&app)?.list_users().await?)
}

#[tauri::command]
pub async fn set_user_disabled<R: Runtime>(
    app: AppHandle<R>,
    id: String,
    disabled: bool,
) -> CmdResult<()> {
    Ok(authed(&app)?.set_user_disabled(&id, disabled).await?)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn p(id: &str) -> Profile {
        Profile {
            id: id.into(),
            name: format!("Server {id}"),
            base_url: format!("https://{id}.test"),
        }
    }

    #[test]
    fn first_profile_becomes_active_and_upsert_replaces() {
        let mut ps = Profiles::default();
        ps.upsert(p("a"));
        ps.upsert(p("b"));
        assert_eq!(ps.active.as_deref(), Some("a"));
        ps.upsert(Profile {
            name: "Renamed".into(),
            ..p("b")
        });
        assert_eq!(ps.profiles.len(), 2);
        assert_eq!(ps.get("b").unwrap().name, "Renamed");
    }

    #[test]
    fn removing_the_active_profile_falls_back() {
        let mut ps = Profiles::default();
        ps.upsert(p("a"));
        ps.upsert(p("b"));
        assert!(ps.remove("a"));
        assert_eq!(ps.active.as_deref(), Some("b"));
        assert!(!ps.remove("missing"));
        assert!(ps.remove("b"));
        assert_eq!(ps.active, None);
        assert!(ps.active_profile().is_none());
    }

    #[test]
    fn set_active_requires_a_known_profile() {
        let mut ps = Profiles::default();
        ps.upsert(p("a"));
        ps.upsert(p("b"));
        assert!(ps.set_active("b"));
        assert_eq!(ps.active_profile().unwrap().id, "b");
        assert!(!ps.set_active("zzz"));
    }

    #[test]
    fn profiles_round_trip_through_json() {
        let mut ps = Profiles::default();
        ps.upsert(p("a"));
        let back: Profiles = serde_json::from_value(json!(ps)).unwrap();
        assert_eq!(back, ps);
    }

    #[test]
    fn base_urls_are_normalized_and_validated() {
        assert_eq!(
            normalize_base_url("https://go.example.com/").unwrap(),
            "https://go.example.com"
        );
        assert_eq!(
            normalize_base_url(" http://127.0.0.1:8000 ").unwrap(),
            "http://127.0.0.1:8000"
        );
        assert!(normalize_base_url("ftp://x").is_err());
        assert!(normalize_base_url("nope").is_err());
    }

    #[test]
    fn api_errors_map_to_the_frontend_shape() {
        let api = archlink_core::Error::Api(archlink_core::ApiError {
            status: 409,
            code: "alias_taken".into(),
            detail: "Alias 'x' is already taken".into(),
        });
        assert_eq!(
            CmdError::from(api),
            CmdError {
                status: Some(409),
                code: "alias_taken".into(),
                detail: "Alias 'x' is already taken".into()
            }
        );
        let other = CmdError::from(archlink_core::Error::Other("boom".into()));
        assert_eq!((other.status, other.code.as_str()), (None, "error"));
        let json = serde_json::to_value(CmdError::new("x", "y")).unwrap();
        assert_eq!(json, json!({"status": null, "code": "x", "detail": "y"}));
    }
}
