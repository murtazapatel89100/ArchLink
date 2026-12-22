//! Async client for every ArchLink API endpoint.

use reqwest::{Method, RequestBuilder, StatusCode, redirect};
use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};
use url::Url;

use crate::error::{ApiError, Error, Result};
use crate::types::*;

const USER_AGENT: &str = concat!("archlink-core/", env!("CARGO_PKG_VERSION"));

/// Query options for [`Client::list_links`].
#[derive(Debug, Clone, Default, Serialize)]
pub struct ListParams {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub page: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub size: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub q: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub include_expired: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub owner: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub include_sparkline: Option<bool>,
}

#[derive(Debug, Clone)]
pub struct Client {
    base: Url,
    http: reqwest::Client,
    credential: Option<String>,
}

#[derive(Deserialize)]
struct ErrorBody {
    detail: String,
    code: String,
}

impl Client {
    /// Client for the server at `base_url` (e.g. `https://archlink.murtazapatel.dev`).
    pub fn new(base_url: &str) -> Result<Self> {
        let mut base = Url::parse(base_url.trim())?;
        if !matches!(base.scheme(), "http" | "https") {
            return Err(Error::Other(format!(
                "server URL must be http(s): {base_url}"
            )));
        }
        if !base.path().ends_with('/') {
            let path = format!("{}/", base.path());
            base.set_path(&path);
        }
        let http = reqwest::Client::builder()
            .user_agent(USER_AGENT)
            // Never follow redirects: short-link redirects are the API's product, not a transport detail.
            .redirect(redirect::Policy::none())
            .build()?;
        Ok(Self {
            base,
            http,
            credential: None,
        })
    }

    /// Attach a credential (admin key, `alk_` API token or `als_` session token).
    pub fn with_credential(mut self, credential: impl Into<String>) -> Self {
        self.credential = Some(credential.into());
        self
    }

    pub fn base_url(&self) -> &Url {
        &self.base
    }

    pub fn has_credential(&self) -> bool {
        self.credential.is_some()
    }

    fn url(&self, path: &str) -> Result<Url> {
        Ok(self.base.join(path.trim_start_matches('/'))?)
    }

    fn request(&self, method: Method, path: &str) -> Result<RequestBuilder> {
        let mut req = self.http.request(method, self.url(path)?);
        if let Some(c) = &self.credential {
            req = req.bearer_auth(c);
        }
        Ok(req)
    }

    async fn error_from(response: reqwest::Response) -> Error {
        let status = response.status();
        let body = response.json::<ErrorBody>().await;
        let (code, detail) = match body {
            Ok(b) => (b.code, b.detail),
            Err(_) => (
                "http_error".to_owned(),
                status
                    .canonical_reason()
                    .unwrap_or("Request failed")
                    .to_owned(),
            ),
        };
        Error::Api(ApiError {
            status: status.as_u16(),
            code,
            detail,
        })
    }

    async fn json<T: DeserializeOwned>(&self, req: RequestBuilder) -> Result<T> {
        let response = req.send().await?;
        if response.status().is_success() {
            Ok(response.json::<T>().await?)
        } else {
            Err(Self::error_from(response).await)
        }
    }

    async fn empty(&self, req: RequestBuilder) -> Result<()> {
        let response = req.send().await?;
        if response.status().is_success() {
            Ok(())
        } else {
            Err(Self::error_from(response).await)
        }
    }

    // --- public -------------------------------------------------------------------------------

    pub async fn health(&self) -> Result<Health> {
        self.json(self.request(Method::GET, "health")?).await
    }

    pub async fn features(&self) -> Result<Features> {
        self.json(self.request(Method::GET, "api/v1/auth/features")?)
            .await
    }

    pub async fn create_guest_link(&self, url: &str) -> Result<GuestLink> {
        let req = self
            .request(Method::POST, "api/v1/links/guest")?
            .json(&serde_json::json!({ "url": url }));
        self.json(req).await
    }

    /// Where `code_or_url` points, via `HEAD` (doesn't count as a click).
    pub async fn expand(&self, code_or_url: &str) -> Result<Expansion> {
        let url = if code_or_url.starts_with("http://") || code_or_url.starts_with("https://") {
            Url::parse(code_or_url)?
        } else {
            self.url(code_or_url.trim_start_matches('/'))?
        };
        let response = self.http.head(url).send().await?;
        match response.status() {
            StatusCode::NOT_FOUND => Ok(Expansion::NotFound),
            StatusCode::GONE => Ok(Expansion::Expired),
            s if s.is_redirection() => {
                let location = response
                    .headers()
                    .get(reqwest::header::LOCATION)
                    .and_then(|v| v.to_str().ok())
                    .ok_or_else(|| Error::Other("redirect without a Location header".into()))?;
                Ok(Expansion::Redirect {
                    location: location.to_owned(),
                })
            }
            _ => Err(Self::error_from(response).await),
        }
    }

    /// Exchange a one-time sign-in code (+ PKCE verifier) for a session token.
    pub async fn exchange_code(
        &self,
        code: &str,
        verifier: &str,
        client_name: &str,
    ) -> Result<SessionToken> {
        let body = serde_json::json!({
            "code": code, "code_verifier": verifier, "client_name": client_name
        });
        self.json(self.request(Method::POST, "api/v1/auth/token")?.json(&body))
            .await
    }

    // --- authenticated ------------------------------------------------------------------------

    pub async fn me(&self) -> Result<AuthInfo> {
        self.json(self.request(Method::GET, "api/v1/auth/me")?)
            .await
    }

    pub async fn logout(&self) -> Result<()> {
        self.empty(self.request(Method::POST, "api/v1/auth/logout")?)
            .await
    }

    pub async fn create_link(&self, body: &LinkCreate) -> Result<Link> {
        self.json(self.request(Method::POST, "api/v1/links")?.json(body))
            .await
    }

    pub async fn list_links(&self, params: &ListParams) -> Result<LinkPage> {
        self.json(self.request(Method::GET, "api/v1/links")?.query(params))
            .await
    }

    pub async fn get_link(&self, code: &str) -> Result<Link> {
        self.json(self.request(Method::GET, &format!("api/v1/links/{}", seg(code)))?)
            .await
    }

    pub async fn delete_link(&self, code: &str) -> Result<()> {
        self.empty(self.request(Method::DELETE, &format!("api/v1/links/{}", seg(code)))?)
            .await
    }

    pub async fn stats(&self, code: &str, days: u32) -> Result<LinkStats> {
        let req = self
            .request(Method::GET, &format!("api/v1/links/{}/stats", seg(code)))?
            .query(&[("days", days)]);
        self.json(req).await
    }

    pub async fn overview(&self, days: u32) -> Result<StatsOverview> {
        let req = self
            .request(Method::GET, "api/v1/stats/overview")?
            .query(&[("days", days)]);
        self.json(req).await
    }

    /// Delete the signed-in user's account, links and tokens (session tokens only).
    pub async fn delete_account(&self) -> Result<()> {
        self.empty(self.request(Method::DELETE, "api/v1/auth/account")?)
            .await
    }

    pub async fn list_tokens(&self) -> Result<Vec<Token>> {
        self.json(self.request(Method::GET, "api/v1/tokens")?).await
    }

    pub async fn create_token(&self, body: &TokenCreate) -> Result<TokenCreated> {
        self.json(self.request(Method::POST, "api/v1/tokens")?.json(body))
            .await
    }

    pub async fn revoke_token(&self, id: &str) -> Result<()> {
        self.empty(self.request(Method::DELETE, &format!("api/v1/tokens/{}", seg(id)))?)
            .await
    }

    pub async fn list_users(&self) -> Result<Vec<User>> {
        self.json(self.request(Method::GET, "api/v1/users")?).await
    }

    pub async fn set_user_disabled(&self, id: &str, disabled: bool) -> Result<()> {
        let action = if disabled { "disable" } else { "enable" };
        let path = format!("api/v1/users/{}/{action}", seg(id));
        self.empty(self.request(Method::POST, &path)?).await
    }
}

/// Percent-encode one path segment.
fn seg(value: &str) -> String {
    url::form_urlencoded::byte_serialize(value.as_bytes())
        .collect::<String>()
        .replace('+', "%20")
}
