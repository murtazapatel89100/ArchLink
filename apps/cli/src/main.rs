//! `archlink` — the ArchLink command-line client (docs/cli.md).

mod cli;
mod commands;
mod config;
mod creds;
mod output;

use std::process::ExitCode;

use clap::Parser;

/// Errors with a specific exit code (docs/cli.md → Exit codes).
#[derive(Debug)]
pub enum CliError {
    Usage(String),
    NotAuthenticated(String),
    NotFound(String),
}

impl std::fmt::Display for CliError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            CliError::Usage(m) | CliError::NotAuthenticated(m) | CliError::NotFound(m) => {
                f.write_str(m)
            }
        }
    }
}

impl std::error::Error for CliError {}

pub fn usage(message: &str) -> anyhow::Error {
    anyhow::anyhow!(CliError::Usage(message.to_owned()))
}

fn exit_code(err: &anyhow::Error) -> u8 {
    if let Some(e) = err.downcast_ref::<CliError>() {
        return match e {
            CliError::Usage(_) => 2,
            CliError::NotAuthenticated(_) => 3,
            CliError::NotFound(_) => 4,
        };
    }
    if let Some(e) = err.downcast_ref::<archlink_core::Error>() {
        return match e.status() {
            Some(401 | 403) => 3,
            Some(404 | 410) => 4,
            Some(409) => 5,
            Some(400 | 422) => 6,
            Some(429) => 7,
            _ => 1,
        };
    }
    1
}

/// Exit quietly when stdout is closed early (`archlink list | head`), like other Unix tools.
fn restore_sigpipe() {
    #[cfg(unix)]
    // SAFETY: called once at startup before any threads exist; SIG_DFL is always a valid handler.
    unsafe {
        libc::signal(libc::SIGPIPE, libc::SIG_DFL);
    }
}

fn main() -> ExitCode {
    restore_sigpipe();
    let cli = cli::Cli::parse();
    let runtime = tokio::runtime::Builder::new_multi_thread()
        .enable_all()
        .build()
        .expect("failed to start the async runtime");
    match runtime.block_on(commands::run(cli)) {
        Ok(()) => ExitCode::SUCCESS,
        Err(err) => {
            eprintln!("error: {err}");
            ExitCode::from(exit_code(&err))
        }
    }
}
