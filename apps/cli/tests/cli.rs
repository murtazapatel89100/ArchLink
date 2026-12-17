use assert_cmd::Command;
use predicates::prelude::*;
use serde_json::{Value, json};
use tempfile::TempDir;
use wiremock::matchers::{header, method, path, query_param};
use wiremock::{Mock, MockServer, ResponseTemplate};

struct Env {
    server: MockServer,
    dir: TempDir,
}

impl Env {
    async fn new() -> Self {
        Self {
            server: MockServer::start().await,
            dir: TempDir::new().unwrap(),
        }
    }

    /// `archlink` pointed at the mock server, with an isolated config and no keychain.
    fn cmd(&self) -> Command {
        let mut c = Command::cargo_bin("archlink").unwrap();
        c.env_clear()
            .env("ARCHLINK_CONFIG", self.dir.path().join("config.toml"))
            .env("ARCHLINK_NO_KEYRING", "1")
            .env("ARCHLINK_SERVER", self.server.uri())
            .env("NO_COLOR", "1");
        c
    }

    fn authed(&self) -> Command {
        let mut c = self.cmd();
        c.env("ARCHLINK_TOKEN", "alk_test");
        c
    }

    async fn mount(&self, m: Mock) {
        m.mount(&self.server).await;
    }
}

fn link(code: &str) -> Value {
    json!({
        "code": code, "short_url": format!("https://go.test/{code}"), "target_url": "https://example.com/long",
        "is_custom": true, "is_guest": false, "created_at": "2026-12-17T10:00:00Z", "expires_at": null,
        "is_expired": false, "click_count": 7, "owner": null
    })
}

fn me() -> Value {
    json!({
        "kind": "token", "user": null, "scopes": ["links:read"], "is_admin": true, "expires_at": null,
        "features": {"tokens": true, "google": false, "guest_links": true, "dev_login": false}
    })
}

fn err(status: u16, code: &str) -> ResponseTemplate {
    ResponseTemplate::new(status)
        .set_body_json(json!({"detail": format!("{code} happened"), "code": code}))
}

#[tokio::test]
async fn help_and_version() {
    let env = Env::new().await;
    env.cmd()
        .arg("--help")
        .assert()
        .success()
        .stdout(predicate::str::contains("shorten"));
    env.cmd()
        .arg("--version")
        .assert()
        .success()
        .stdout(predicate::str::contains("archlink"));
}

#[tokio::test]
async fn health_works_without_credentials() {
    let env = Env::new().await;
    env.mount(
        Mock::given(method("GET"))
            .and(path("/health"))
            .respond_with(
                ResponseTemplate::new(200)
                    .set_body_json(json!({"status":"ok","version":"0.1.0","database":"ok"})),
            ),
    )
    .await;
    env.cmd()
        .arg("health")
        .assert()
        .success()
        .stdout(predicate::str::contains("database ok"));
    env.cmd()
        .args(["health", "--json"])
        .assert()
        .success()
        .stdout(predicate::str::contains("\"status\": \"ok\""));
}

#[tokio::test]
async fn shorten_requires_a_credential() {
    let env = Env::new().await;
    env.cmd()
        .args(["shorten", "https://example.com"])
        .assert()
        .code(3)
        .stderr(predicate::str::contains("not signed in"));
}

#[tokio::test]
async fn shorten_prints_the_short_url() {
    let env = Env::new().await;
    env.mount(
        Mock::given(method("POST"))
            .and(path("/api/v1/links"))
            .and(header("authorization", "Bearer alk_test"))
            .respond_with(ResponseTemplate::new(201).set_body_json(link("promo"))),
    )
    .await;
    env.authed()
        .args(["shorten", "https://example.com/long", "--alias", "promo"])
        .assert()
        .success()
        .stdout(predicate::str::contains("https://go.test/promo"));
    env.authed()
        .args(["shorten", "https://example.com/long", "-q"])
        .assert()
        .success()
        .stdout("https://go.test/promo\n");
    let out = env
        .authed()
        .args(["shorten", "https://example.com/long", "--json"])
        .output()
        .unwrap();
    let body: Value = serde_json::from_slice(&out.stdout).unwrap();
    assert_eq!(body["code"], "promo");
}

#[tokio::test]
async fn guest_links_need_no_credential() {
    let env = Env::new().await;
    env.mount(Mock::given(method("POST")).and(path("/api/v1/links/guest")).respond_with(
        ResponseTemplate::new(201).set_body_json(json!({
            "code": "Xr4pQ2a", "short_url": "https://go.test/Xr4pQ2a", "target_url": "https://example.com",
            "created_at": "2026-12-17T10:00:00Z", "expires_at": "2026-12-24T10:00:00Z"
        })),
    ))
    .await;
    env.cmd()
        .args(["shorten", "https://example.com", "--guest", "--qr"])
        .assert()
        .success()
        .stdout(
            predicate::str::contains("https://go.test/Xr4pQ2a")
                .and(predicate::str::contains("no stats")),
        );
    env.cmd()
        .args(["shorten", "https://example.com", "--guest", "--alias", "x"])
        .assert()
        .code(2);
}

#[tokio::test]
async fn bad_expiry_is_a_usage_error() {
    let env = Env::new().await;
    env.authed()
        .args(["shorten", "https://example.com", "--expires", "someday"])
        .assert()
        .code(2)
        .stderr(predicate::str::contains("not a duration"));
}

#[tokio::test]
async fn exit_codes_follow_api_errors() {
    let env = Env::new().await;
    for (code, status, api_code) in [
        ("missing", 404, "link_not_found"),
        ("old", 410, "link_expired"),
    ] {
        env.mount(
            Mock::given(method("GET"))
                .and(path(format!("/api/v1/links/{code}")))
                .respond_with(err(status, api_code)),
        )
        .await;
    }
    env.authed()
        .args(["info", "missing"])
        .assert()
        .code(4)
        .stderr(predicate::str::contains("(link_not_found)"));
    env.authed().args(["info", "old"]).assert().code(4);

    let env = Env::new().await;
    env.mount(
        Mock::given(method("POST"))
            .and(path("/api/v1/links"))
            .respond_with(err(409, "alias_taken")),
    )
    .await;
    env.authed()
        .args(["shorten", "https://a.com", "--alias", "x1x"])
        .assert()
        .code(5);

    let env = Env::new().await;
    env.mount(
        Mock::given(method("POST"))
            .and(path("/api/v1/links"))
            .respond_with(err(422, "validation_error")),
    )
    .await;
    env.authed()
        .args(["shorten", "https://a.com"])
        .assert()
        .code(6);

    let env = Env::new().await;
    env.mount(
        Mock::given(method("POST"))
            .and(path("/api/v1/links"))
            .respond_with(err(429, "rate_limited")),
    )
    .await;
    env.authed()
        .args(["shorten", "https://a.com"])
        .assert()
        .code(7);

    let env = Env::new().await;
    env.mount(
        Mock::given(method("GET"))
            .and(path("/api/v1/auth/me"))
            .respond_with(err(401, "unauthorized")),
    )
    .await;
    env.authed().arg("whoami").assert().code(3);
}

#[tokio::test]
async fn unreachable_server_is_exit_1() {
    let env = Env::new().await;
    env.cmd()
        .env("ARCHLINK_SERVER", "http://127.0.0.1:9")
        .arg("health")
        .assert()
        .code(1)
        .stderr(predicate::str::contains("could not reach the server"));
}

#[tokio::test]
async fn list_walks_all_pages() {
    let env = Env::new().await;
    for (page, code) in [("1", "first"), ("2", "second")] {
        env.mount(
            Mock::given(method("GET")).and(path("/api/v1/links")).and(query_param("page", page)).respond_with(
                ResponseTemplate::new(200).set_body_json(json!({
                    "items": [link(code)], "total": 2, "page": page.parse::<i64>().unwrap(), "size": 100, "pages": 2
                })),
            ),
        )
        .await;
    }
    env.authed()
        .args(["list", "--all"])
        .assert()
        .success()
        .stdout(predicate::str::contains("first").and(predicate::str::contains("second")));
    env.authed()
        .arg("list")
        .assert()
        .success()
        .stdout(predicate::str::contains("page 1 of 2 · 2 links"));
}

#[tokio::test]
async fn expand_and_delete() {
    let env = Env::new().await;
    env.mount(
        Mock::given(method("HEAD"))
            .and(path("/promo"))
            .respond_with(
                ResponseTemplate::new(307).insert_header("location", "https://example.com/long"),
            ),
    )
    .await;
    env.mount(
        Mock::given(method("HEAD"))
            .and(path("/gone"))
            .respond_with(ResponseTemplate::new(410)),
    )
    .await;
    env.mount(
        Mock::given(method("DELETE"))
            .and(path("/api/v1/links/promo"))
            .respond_with(ResponseTemplate::new(204)),
    )
    .await;

    env.cmd()
        .args(["expand", "promo"])
        .assert()
        .success()
        .stdout("https://example.com/long\n");
    env.cmd()
        .args(["expand", "gone"])
        .assert()
        .code(4)
        .stderr(predicate::str::contains("expired"));
    // Without a TTY, deleting needs --yes.
    env.authed().args(["delete", "promo"]).assert().code(2);
    env.authed()
        .args(["delete", "promo", "--yes"])
        .assert()
        .success()
        .stdout("Deleted promo\n");
}

#[tokio::test]
async fn token_create_prints_the_secret_once() {
    let env = Env::new().await;
    env.mount(Mock::given(method("POST")).and(path("/api/v1/tokens")).respond_with(
        ResponseTemplate::new(201).set_body_json(json!({
            "id": "t1", "name": "ci", "prefix": "alk_abcdef", "scopes": ["links:read"], "owner": null,
            "created_at": "2026-12-17T10:00:00Z", "expires_at": null, "last_used_at": null, "revoked": false,
            "token": "alk_abcdefSECRET"
        })),
    ))
    .await;
    env.authed()
        .args(["token", "create", "--name", "ci", "--scopes", "links:read"])
        .assert()
        .success()
        .stdout(predicate::str::starts_with("alk_abcdefSECRET\n"));
    env.authed()
        .args([
            "token",
            "create",
            "--name",
            "ci",
            "--scopes",
            "tokens:manage",
        ])
        .assert()
        .code(2);
}

#[tokio::test]
async fn login_with_token_stores_it_and_logout_forgets_it() {
    let env = Env::new().await;
    env.mount(
        Mock::given(method("GET"))
            .and(path("/api/v1/auth/features"))
            .respond_with(ResponseTemplate::new(200).set_body_json(
                json!({"tokens": true, "google": false, "guest_links": true, "dev_login": false, "public_base_url": "https://go.test"}),
            )),
    )
    .await;
    env.mount(
        Mock::given(method("GET"))
            .and(path("/api/v1/auth/me"))
            .and(header("authorization", "Bearer alk_stdin"))
            .respond_with(ResponseTemplate::new(200).set_body_json(me())),
    )
    .await;

    env.cmd()
        .args(["login", "--with-token"])
        .write_stdin("alk_stdin\n")
        .assert()
        .success()
        .stderr(predicate::str::contains("config file"))
        .stdout(predicate::str::contains("Signed in"));
    let config = std::fs::read_to_string(env.dir.path().join("config.toml")).unwrap();
    assert!(config.contains("alk_stdin"));
    assert!(config.contains(&env.server.uri()));

    // The stored credential is used without ARCHLINK_SERVER / ARCHLINK_TOKEN.
    let mut c = env.cmd();
    c.env_remove("ARCHLINK_SERVER");
    c.arg("whoami")
        .assert()
        .success()
        .stdout(predicate::str::contains("admin key"));

    env.cmd().arg("logout").assert().success();
    let config = std::fs::read_to_string(env.dir.path().join("config.toml")).unwrap();
    assert!(!config.contains("alk_stdin"));
}

#[tokio::test]
async fn login_rejects_google_when_disabled() {
    let env = Env::new().await;
    env.mount(
        Mock::given(method("GET"))
            .and(path("/api/v1/auth/features"))
            .respond_with(ResponseTemplate::new(200).set_body_json(
                json!({"tokens": true, "google": false, "guest_links": true, "dev_login": false, "public_base_url": "https://go.test"}),
            )),
    )
    .await;
    env.cmd()
        .args(["login", "--google"])
        .assert()
        .code(2)
        .stderr(predicate::str::contains("Google sign-in"));
}

#[tokio::test]
async fn profiles() {
    let env = Env::new().await;
    let mut c = env.cmd();
    c.env_remove("ARCHLINK_SERVER");
    c.args(["profile", "add", "home", "--server", "https://go.home.test"])
        .assert()
        .success();
    env.cmd()
        .args(["profile", "add", "work", "--server", "https://go.work.test"])
        .assert()
        .success();
    env.cmd()
        .args(["profile", "use", "work"])
        .assert()
        .success();
    env.cmd()
        .args(["profile", "list"])
        .assert()
        .success()
        .stdout(
            predicate::str::contains("home")
                .and(predicate::str::contains("* ").or(predicate::str::contains("│ *"))),
        );
    env.cmd().args(["profile", "use", "nope"]).assert().code(2);
    env.cmd()
        .args(["profile", "add", "bad", "--server", "ftp://x"])
        .assert()
        .failure();
    env.cmd()
        .args(["profile", "remove", "work"])
        .assert()
        .success();
    let config = std::fs::read_to_string(env.dir.path().join("config.toml")).unwrap();
    assert!(config.contains("active_profile = \"home\""));
}

#[tokio::test]
async fn no_server_is_a_usage_error() {
    let env = Env::new().await;
    let mut c = env.cmd();
    c.env_remove("ARCHLINK_SERVER");
    c.arg("health")
        .assert()
        .code(2)
        .stderr(predicate::str::contains("no server configured"));
}

#[tokio::test]
async fn completions() {
    let env = Env::new().await;
    env.cmd()
        .args(["completions", "bash"])
        .assert()
        .success()
        .stdout(predicate::str::contains("archlink"));
}
