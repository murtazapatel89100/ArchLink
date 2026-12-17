//! Serde mirrors of the API schemas (docs/api.md, packages/api-client/openapi.json).

use chrono::{DateTime, NaiveDate, Utc};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct Owner {
    pub id: String,
    pub email: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Link {
    pub code: String,
    pub short_url: String,
    pub target_url: String,
    pub is_custom: bool,
    pub is_guest: bool,
    pub created_at: DateTime<Utc>,
    pub expires_at: Option<DateTime<Utc>>,
    pub is_expired: bool,
    pub click_count: i64,
    pub owner: Option<Owner>,
    /// Clicks per day for the last 14 days (only when requested).
    #[serde(default)]
    pub sparkline: Option<Vec<i64>>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct LinkPage {
    pub items: Vec<Link>,
    pub total: i64,
    pub page: i64,
    pub size: i64,
    pub pages: i64,
}

#[derive(Debug, Clone, Default, Serialize)]
pub struct LinkCreate {
    pub url: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub alias: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expires_at: Option<DateTime<Utc>>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct GuestLink {
    pub code: String,
    pub short_url: String,
    pub target_url: String,
    pub created_at: DateTime<Utc>,
    pub expires_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct StatsRange {
    pub from: DateTime<Utc>,
    pub to: DateTime<Utc>,
    pub days: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct DayClicks {
    pub date: NaiveDate,
    pub clicks: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct CountryClicks {
    pub country: String,
    pub clicks: i64,
    pub percentage: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct DeviceClicks {
    pub device: String,
    pub clicks: i64,
    pub percentage: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ReferrerClicks {
    pub referrer: String,
    pub clicks: i64,
    pub percentage: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct LinkStats {
    pub code: String,
    pub total_clicks: i64,
    pub clicks_in_range: i64,
    pub range: StatsRange,
    pub clicks_per_day: Vec<DayClicks>,
    pub top_countries: Vec<CountryClicks>,
    pub devices: Vec<DeviceClicks>,
    pub top_referrers: Vec<ReferrerClicks>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Token {
    pub id: String,
    pub name: String,
    pub prefix: String,
    pub scopes: Vec<String>,
    pub owner: Option<Owner>,
    pub created_at: DateTime<Utc>,
    pub expires_at: Option<DateTime<Utc>>,
    pub last_used_at: Option<DateTime<Utc>>,
    pub revoked: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct TokenCreated {
    #[serde(flatten)]
    pub info: Token,
    /// The secret. Shown once; never stored by the server.
    pub token: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct TokenCreate {
    pub name: String,
    pub scopes: Vec<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expires_at: Option<DateTime<Utc>>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct User {
    pub id: String,
    pub email: String,
    pub name: Option<String>,
    pub avatar_url: Option<String>,
    pub role: String,
    pub created_at: DateTime<Utc>,
    pub last_login_at: Option<DateTime<Utc>>,
    pub disabled: bool,
    pub links_count: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct Features {
    pub tokens: bool,
    pub google: bool,
    pub guest_links: bool,
    pub dev_login: bool,
    /// Base URL that short links are served from.
    #[serde(default)]
    pub public_base_url: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct AuthInfo {
    pub kind: String,
    pub user: Option<User>,
    pub scopes: Vec<String>,
    pub is_admin: bool,
    pub expires_at: Option<DateTime<Utc>>,
    pub features: Features,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct SessionToken {
    pub token: String,
    pub expires_at: DateTime<Utc>,
    pub user: User,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct Health {
    pub status: String,
    pub version: String,
    pub database: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct TopLink {
    pub code: String,
    pub short_url: String,
    pub target_url: String,
    pub clicks: i64,
}

/// Totals across every link the caller can see.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct StatsOverview {
    pub links: i64,
    pub total_clicks: i64,
    pub clicks_in_range: i64,
    pub range: StatsRange,
    pub clicks_per_day: Vec<DayClicks>,
    pub top_links: Vec<TopLink>,
}

/// Where a short link points, from a `HEAD` request (never counted as a click).
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub enum Expansion {
    Redirect { location: String },
    Expired,
    NotFound,
}
