//! Sign-in through the ArchLink API broker (ADR-0013): PKCE, a loopback listener and the `oob` flow.

use std::time::Duration;

use base64::Engine;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use sha2::{Digest, Sha256};
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::TcpListener;
use url::Url;

use crate::error::{Error, Result};

/// The literal redirect URI for headless sign-in: the API shows the code on a page to copy.
pub const OOB: &str = "oob";

/// A PKCE verifier and its S256 challenge (RFC 7636).
#[derive(Debug, Clone)]
pub struct Pkce {
    pub verifier: String,
    pub challenge: String,
}

impl Pkce {
    pub fn new() -> Self {
        let verifier = random_token(48); // 64 characters
        let challenge = challenge_for(&verifier);
        Self {
            verifier,
            challenge,
        }
    }
}

impl Default for Pkce {
    fn default() -> Self {
        Self::new()
    }
}

pub fn challenge_for(verifier: &str) -> String {
    URL_SAFE_NO_PAD.encode(Sha256::digest(verifier.as_bytes()))
}

/// Random URL-safe string from `nbytes` of CSPRNG output.
pub fn random_token(nbytes: usize) -> String {
    let mut bytes = vec![0u8; nbytes];
    rand::fill(&mut bytes[..]);
    URL_SAFE_NO_PAD.encode(bytes)
}

/// The browser URL that starts sign-in. `provider` is `None` (server default), `google` or `dev`.
pub fn authorize_url(
    base: &Url,
    redirect_uri: &str,
    pkce: &Pkce,
    state: &str,
    provider: Option<&str>,
) -> Result<Url> {
    let mut url = base.join("api/v1/auth/google/start")?;
    {
        let mut q = url.query_pairs_mut();
        q.append_pair("redirect_uri", redirect_uri)
            .append_pair("code_challenge", &pkce.challenge)
            .append_pair("code_challenge_method", "S256")
            .append_pair("state", state);
        if let Some(p) = provider {
            q.append_pair("provider", p);
        }
    }
    Ok(url)
}

/// A one-shot HTTP listener on 127.0.0.1 that receives the sign-in redirect.
pub struct Loopback {
    listener: TcpListener,
    pub redirect_uri: String,
}

const DONE_PAGE: &str = "<!doctype html><meta charset=utf-8><title>ArchLink</title>\
<body style=\"font-family:system-ui;background:#0b0f14;color:#fff;display:grid;place-items:center;\
min-height:100vh;margin:0\"><main><h1>You're signed in</h1>\
<p style=\"color:#9ca3af\">You can close this tab and return to ArchLink.</p></main>";

impl Loopback {
    pub async fn bind() -> Result<Self> {
        let listener = TcpListener::bind(("127.0.0.1", 0)).await?;
        let port = listener.local_addr()?.port();
        Ok(Self {
            listener,
            redirect_uri: format!("http://127.0.0.1:{port}/callback"),
        })
    }

    /// Wait for `GET /callback?code=…&state=…` and return the code.
    pub async fn wait_for_code(self, expected_state: &str, timeout: Duration) -> Result<String> {
        tokio::time::timeout(timeout, self.accept_loop(expected_state))
            .await
            .map_err(|_| Error::Other("timed out waiting for the browser sign-in".into()))?
    }

    async fn accept_loop(self, expected_state: &str) -> Result<String> {
        loop {
            let (mut stream, _) = self.listener.accept().await?;
            let mut buf = vec![0u8; 8192];
            let n = stream.read(&mut buf).await?;
            let request = String::from_utf8_lossy(&buf[..n]);
            let target = request.split_whitespace().nth(1).unwrap_or("/");
            let url = Url::parse(&format!("http://127.0.0.1{target}"))?;

            if url.path() != "/callback" {
                let _ = stream
                    .write_all(b"HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\n\r\n")
                    .await;
                continue;
            }
            let param = |name: &str| {
                url.query_pairs()
                    .find(|(k, _)| k == name)
                    .map(|(_, v)| v.into_owned())
            };
            let response = format!(
                "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\n\
                 Content-Length: {}\r\nConnection: close\r\n\r\n{DONE_PAGE}",
                DONE_PAGE.len()
            );
            let _ = stream.write_all(response.as_bytes()).await;

            if param("state").as_deref() != Some(expected_state) {
                return Err(Error::Other(
                    "sign-in response had the wrong state; try again".into(),
                ));
            }
            if let Some(error) = param("error") {
                let detail = param("error_description").unwrap_or(error);
                return Err(Error::Other(format!("sign-in failed: {detail}")));
            }
            return param("code")
                .ok_or_else(|| Error::Other("sign-in response had no code".into()));
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn s256_matches_the_api_implementation() {
        // Same value as app.services.identity.pkce_challenge() in the Python API.
        assert_eq!(
            challenge_for("dBjftJeZ4CVP-mJ92IgOJ4fs3XdTrkKAuAOpp-LWXZM"),
            "PzM_GVeSmUL7Ovx8azUpFYFcz9krmKij2l53s8TSu1A"
        );
    }

    #[test]
    fn pkce_is_random_and_valid_length() {
        let (a, b) = (Pkce::new(), Pkce::new());
        assert_ne!(a.verifier, b.verifier);
        assert!((43..=128).contains(&a.verifier.len()));
        assert_eq!(a.challenge, challenge_for(&a.verifier));
    }

    #[test]
    fn authorize_url_has_all_parameters() {
        let base = Url::parse("https://go.example.com/").unwrap();
        let pkce = Pkce::new();
        let url = authorize_url(&base, OOB, &pkce, "st", Some("dev")).unwrap();
        let q: std::collections::HashMap<_, _> = url.query_pairs().into_owned().collect();
        assert_eq!(url.path(), "/api/v1/auth/google/start");
        assert_eq!(q["redirect_uri"], "oob");
        assert_eq!(q["code_challenge"], pkce.challenge);
        assert_eq!(q["code_challenge_method"], "S256");
        assert_eq!(q["state"], "st");
        assert_eq!(q["provider"], "dev");
    }
}
