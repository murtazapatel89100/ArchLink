//! Rust client for the ArchLink API, shared by the CLI and the desktop app.
//!
//! Deliberately UI-agnostic: no keychain, config files or terminal output — those live in each app
//! (ADR-0011).

pub mod client;
pub mod duration;
pub mod error;
pub mod oauth;
pub mod types;

pub use client::{Client, ListParams};
pub use error::{ApiError, Error, Result};
pub use types::*;
