use std::time::Duration;

use archlink_core::oauth::{Loopback, Pkce, authorize_url};
use archlink_core::{Client, Error, Expansion, LinkCreate, ListParams, TokenCreate};
use serde_json::json;
use wiremock::matchers::{body_json, header, method, path, query_param};
use wiremock::{Mock, MockServer, ResponseTemplate};

fn link_json(code: &str) -> serde_json::Value {
    json!({
        "code": code, "short_url": format!("https://go.test/{code}"), "target_url": "https://example.com",
        "is_custom": true, "is_guest": false, "created_at": "2026-12-17T10:00:00Z",
        "expires_at": null, "is_expired": false, "click_count": 3, "owner": null
    })
}

#[tokio::test]
async fn sends_credentials_and_parses_links() {
    let server = MockServer::start().await;
    Mock::given(method("POST"))
        .and(path("/api/v1/links"))
        .and(header("authorization", "Bearer alk_secret"))
        .and(body_json(
            json!({"url": "https://example.com", "alias": "promo"}),
        ))
        .respond_with(ResponseTemplate::new(201).set_body_json(link_json("promo")))
        .mount(&server)
        .await;
    let client = Client::new(&server.uri())
        .unwrap()
        .with_credential("alk_secret");
    let link = client
        .create_link(&LinkCreate {
            url: "https://example.com".into(),
            alias: Some("promo".into()),
            expires_at: None,
        })
        .await
        .unwrap();
    assert_eq!(link.code, "promo");
    assert_eq!(link.click_count, 3);
}

#[tokio::test]
async fn list_sends_query_parameters() {
    let server = MockServer::start().await;
    Mock::given(method("GET"))
        .and(path("/api/v1/links"))
        .and(query_param("size", "5"))
        .and(query_param("q", "promo"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "items": [link_json("promo")], "total": 1, "page": 1, "size": 5, "pages": 1
        })))
        .mount(&server)
        .await;
    let client = Client::new(&server.uri()).unwrap();
    let page = client
        .list_links(&ListParams {
            size: Some(5),
            q: Some("promo".into()),
            ..Default::default()
        })
        .await
        .unwrap();
    assert_eq!(page.items.len(), 1);
}

#[tokio::test]
async fn maps_api_errors() {
    let server = MockServer::start().await;
    Mock::given(method("POST"))
        .and(path("/api/v1/links"))
        .respond_with(ResponseTemplate::new(409).set_body_json(json!({
            "detail": "Alias 'promo' is already taken", "code": "alias_taken"
        })))
        .mount(&server)
        .await;
    let err = Client::new(&server.uri())
        .unwrap()
        .create_link(&LinkCreate {
            url: "https://a.com".into(),
            ..Default::default()
        })
        .await
        .unwrap_err();
    assert_eq!(err.status(), Some(409));
    assert_eq!(err.code(), Some("alias_taken"));
    assert_eq!(
        err.to_string(),
        "Alias 'promo' is already taken (alias_taken)"
    );
}

#[tokio::test]
async fn non_json_errors_still_map() {
    let server = MockServer::start().await;
    Mock::given(method("GET"))
        .respond_with(ResponseTemplate::new(502))
        .mount(&server)
        .await;
    let err = Client::new(&server.uri())
        .unwrap()
        .health()
        .await
        .unwrap_err();
    assert_eq!(err.status(), Some(502));
    assert_eq!(err.code(), Some("http_error"));
}

#[tokio::test]
async fn expand_uses_head_without_following() {
    let server = MockServer::start().await;
    Mock::given(method("HEAD"))
        .and(path("/promo"))
        .respond_with(ResponseTemplate::new(307).insert_header("location", "https://example.com/x"))
        .mount(&server)
        .await;
    Mock::given(method("HEAD"))
        .and(path("/old"))
        .respond_with(ResponseTemplate::new(410))
        .mount(&server)
        .await;
    Mock::given(method("HEAD"))
        .and(path("/nope"))
        .respond_with(ResponseTemplate::new(404))
        .mount(&server)
        .await;
    let client = Client::new(&server.uri()).unwrap();
    assert_eq!(
        client.expand("promo").await.unwrap(),
        Expansion::Redirect {
            location: "https://example.com/x".into()
        }
    );
    assert_eq!(
        client
            .expand(&format!("{}/old", server.uri()))
            .await
            .unwrap(),
        Expansion::Expired
    );
    assert_eq!(client.expand("/nope").await.unwrap(), Expansion::NotFound);
}

#[tokio::test]
async fn tokens_and_stats_paths() {
    let server = MockServer::start().await;
    Mock::given(method("GET"))
        .and(path("/api/v1/links/a%20b/stats"))
        .and(query_param("days", "7"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "code": "a b", "total_clicks": 1, "clicks_in_range": 1,
            "range": {"from": "2026-12-11T00:00:00Z", "to": "2026-12-17T10:00:00Z", "days": 7},
            "clicks_per_day": [{"date": "2026-12-17", "clicks": 1}],
            "top_countries": [{"country": "IN", "clicks": 1, "percentage": 100.0}],
            "devices": [], "top_referrers": []
        })))
        .mount(&server)
        .await;
    Mock::given(method("POST"))
        .and(path("/api/v1/tokens"))
        .respond_with(ResponseTemplate::new(201).set_body_json(json!({
            "id": "t1", "name": "ci", "prefix": "alk_abcdef", "scopes": ["links:read"], "owner": null,
            "created_at": "2026-12-17T10:00:00Z", "expires_at": null, "last_used_at": null,
            "revoked": false, "token": "alk_abcdefSECRET"
        })))
        .mount(&server)
        .await;
    Mock::given(method("DELETE"))
        .and(path("/api/v1/tokens/t1"))
        .respond_with(ResponseTemplate::new(204))
        .mount(&server)
        .await;

    let client = Client::new(&server.uri()).unwrap().with_credential("key");
    assert_eq!(
        client.stats("a b", 7).await.unwrap().top_countries[0].country,
        "IN"
    );
    let created = client
        .create_token(&TokenCreate {
            name: "ci".into(),
            scopes: vec!["links:read".into()],
            expires_at: None,
        })
        .await
        .unwrap();
    assert_eq!(created.token, "alk_abcdefSECRET");
    assert_eq!(created.info.prefix, "alk_abcdef");
    client.revoke_token("t1").await.unwrap();
}

#[tokio::test]
async fn rejects_non_http_urls() {
    assert!(matches!(
        Client::new("ftp://example.com"),
        Err(Error::Other(_))
    ));
    assert!(matches!(
        Client::new("not a url"),
        Err(Error::InvalidUrl(_))
    ));
}

#[tokio::test]
async fn base_path_is_preserved() {
    let server = MockServer::start().await;
    Mock::given(method("GET"))
        .and(path("/prefix/health"))
        .respond_with(
            ResponseTemplate::new(200)
                .set_body_json(json!({"status":"ok","version":"0.1.0","database":"ok"})),
        )
        .mount(&server)
        .await;
    let client = Client::new(&format!("{}/prefix", server.uri())).unwrap();
    assert_eq!(client.health().await.unwrap().status, "ok");
}

#[tokio::test]
async fn loopback_receives_the_code() {
    let loopback = Loopback::bind().await.unwrap();
    let redirect = loopback.redirect_uri.clone();
    let waiter =
        tokio::spawn(async move { loopback.wait_for_code("st8", Duration::from_secs(5)).await });
    let http = reqwest::Client::new();
    // Stray requests (favicon) are ignored.
    let _ = http
        .get(redirect.replace("/callback", "/favicon.ico"))
        .send()
        .await;
    let page = http
        .get(format!("{redirect}?code=one-time&state=st8"))
        .send()
        .await
        .unwrap();
    assert!(page.text().await.unwrap().contains("signed in"));
    assert_eq!(waiter.await.unwrap().unwrap(), "one-time");
}

#[tokio::test]
async fn loopback_rejects_wrong_state_and_errors() {
    for query in [
        "code=x&state=other",
        "error=access_denied&error_description=cancelled&state=st8",
    ] {
        let loopback = Loopback::bind().await.unwrap();
        let redirect = loopback.redirect_uri.clone();
        let waiter =
            tokio::spawn(
                async move { loopback.wait_for_code("st8", Duration::from_secs(5)).await },
            );
        let _ = reqwest::get(format!("{redirect}?{query}")).await;
        assert!(waiter.await.unwrap().is_err(), "{query}");
    }
}

#[tokio::test]
async fn loopback_times_out() {
    let loopback = Loopback::bind().await.unwrap();
    let err = loopback
        .wait_for_code("st8", Duration::from_millis(50))
        .await
        .unwrap_err();
    assert!(err.to_string().contains("timed out"));
}

#[test]
fn authorize_url_targets_the_server() {
    let client = Client::new("https://go.example.com").unwrap();
    let url = authorize_url(
        client.base_url(),
        "http://127.0.0.1:5/callback",
        &Pkce::new(),
        "s",
        None,
    )
    .unwrap();
    assert!(
        url.as_str()
            .starts_with("https://go.example.com/api/v1/auth/google/start?")
    );
}
