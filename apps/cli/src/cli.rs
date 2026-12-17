use clap::{Args, Parser, Subcommand, ValueEnum};
use clap_complete::Shell;

/// Manage an ArchLink server from your terminal.
#[derive(Debug, Parser)]
#[command(name = "archlink", version, about, propagate_version = true)]
pub struct Cli {
    #[command(flatten)]
    pub global: Global,
    #[command(subcommand)]
    pub command: Command,
}

#[derive(Debug, Args)]
pub struct Global {
    /// Server URL (overrides the profile)
    #[arg(long, global = true, env = "ARCHLINK_SERVER")]
    pub server: Option<String>,
    /// Credential: admin key, API token (alk_…) or session token (als_…). Never stored.
    #[arg(long, global = true, env = "ARCHLINK_TOKEN", hide_env_values = true)]
    pub token: Option<String>,
    /// Profile to use
    #[arg(long, global = true, env = "ARCHLINK_PROFILE")]
    pub profile: Option<String>,
    /// Print the raw API response as JSON
    #[arg(long, global = true)]
    pub json: bool,
    /// Disable colors (also honours NO_COLOR)
    #[arg(long, global = true)]
    pub no_color: bool,
    /// Only print essential output
    #[arg(short, long, global = true)]
    pub quiet: bool,
}

#[derive(Debug, Subcommand)]
pub enum Command {
    /// Sign in with Google or a token and remember the credential
    Login(LoginArgs),
    /// Forget the stored credential (and revoke it if it's a session)
    Logout,
    /// Show who you are signed in as
    Whoami,
    /// Manage server profiles
    #[command(subcommand)]
    Profile(ProfileCommand),
    /// Shorten a URL
    Shorten(ShortenArgs),
    /// List your links
    List(ListArgs),
    /// Show one link
    Info { code: String },
    /// Click statistics for a link
    Stats {
        code: String,
        /// Days to cover (1-365)
        #[arg(long, default_value_t = 30, value_parser = clap::value_parser!(u32).range(1..=365))]
        days: u32,
    },
    /// Delete a link
    Delete {
        code: String,
        /// Don't ask for confirmation
        #[arg(short, long)]
        yes: bool,
    },
    /// Open a short link in the browser
    Open { code: String },
    /// Show where a short link points (doesn't count as a click)
    Expand { code_or_url: String },
    /// Check the server's health
    Health,
    /// Manage API tokens
    #[command(subcommand)]
    Token(TokenCommand),
    /// Print a shell completion script
    Completions { shell: Shell },
}

#[derive(Debug, Args)]
pub struct LoginArgs {
    /// Sign in with a token or admin key (prompted if no value is given)
    #[arg(long, num_args = 0..=1, default_missing_value = "", conflicts_with = "google")]
    pub with_token: Option<String>,
    /// Sign in with Google in your browser
    #[arg(long)]
    pub google: bool,
    /// Don't open a browser: print the URL and paste the code back (SSH / headless)
    #[arg(long, requires = "google")]
    pub no_browser: bool,
}

#[derive(Debug, Subcommand)]
pub enum ProfileCommand {
    /// List profiles
    List,
    /// Make a profile the default
    Use { name: String },
    /// Add or update a profile
    Add {
        name: String,
        #[arg(long)]
        server: String,
    },
    /// Remove a profile and its stored credential
    Remove { name: String },
}

#[derive(Debug, Args)]
pub struct ShortenArgs {
    pub url: String,
    /// Custom alias (3-32 characters: letters, digits, - and _)
    #[arg(long)]
    pub alias: Option<String>,
    /// Expiry: relative (30m, 2h, 7d, 4w) or a date (2027-01-31 / RFC 3339)
    #[arg(long)]
    pub expires: Option<String>,
    /// Create a guest link without signing in (expires after 7 days, no stats)
    #[arg(long, conflicts_with_all = ["alias", "expires"])]
    pub guest: bool,
    /// Copy the short URL to the clipboard
    #[arg(long)]
    pub copy: bool,
    /// Print a QR code
    #[arg(long)]
    pub qr: bool,
}

#[derive(Debug, Args)]
pub struct ListArgs {
    #[arg(long, default_value_t = 1)]
    pub page: u32,
    #[arg(long, default_value_t = 20, value_parser = clap::value_parser!(u32).range(1..=100))]
    pub size: u32,
    /// Filter by code or target URL
    #[arg(long)]
    pub search: Option<String>,
    /// Hide expired links
    #[arg(long)]
    pub active: bool,
    /// Fetch every page
    #[arg(long)]
    pub all: bool,
}

#[derive(Debug, Subcommand)]
pub enum TokenCommand {
    /// Create an API token (the secret is shown once)
    Create {
        #[arg(long)]
        name: String,
        /// Comma-separated scopes
        #[arg(
            long,
            value_delimiter = ',',
            default_value = "links:read,links:write,stats:read"
        )]
        scopes: Vec<Scope>,
        /// Expiry: relative (30d, 12w) or a date
        #[arg(long)]
        expires: Option<String>,
    },
    /// List API tokens
    List,
    /// Revoke an API token
    Revoke { id: String },
}

#[derive(Debug, Clone, Copy, ValueEnum)]
pub enum Scope {
    #[value(name = "links:read")]
    LinksRead,
    #[value(name = "links:write")]
    LinksWrite,
    #[value(name = "stats:read")]
    StatsRead,
}

impl Scope {
    pub fn as_str(self) -> &'static str {
        match self {
            Scope::LinksRead => "links:read",
            Scope::LinksWrite => "links:write",
            Scope::StatsRead => "stats:read",
        }
    }
}
