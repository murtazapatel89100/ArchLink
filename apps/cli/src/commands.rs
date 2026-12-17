use std::io::{BufRead, IsTerminal};
use std::time::Duration;

use anyhow::{Context, Result, anyhow, bail};
use archlink_core::oauth::{self, Loopback, OOB, Pkce};
use archlink_core::{
    Client, Expansion, Link, LinkCreate, ListParams, TokenCreate, duration::parse_expiry,
};
use chrono::{DateTime, Local, Utc};
use clap::CommandFactory;
use dialoguer::{Confirm, Input, Password, Select};

use crate::cli::{
    Cli, Command, Global, ListArgs, LoginArgs, ProfileCommand, ShortenArgs, TokenCommand,
};
use crate::config::Config;
use crate::creds::{self, Stored};
use crate::output::{Out, warn_stderr};
use crate::{CliError, usage};

const LOGIN_TIMEOUT: Duration = Duration::from_secs(300);

/// Everything a command needs: resolved profile, server and (optional) credential.
struct Ctx {
    config: Config,
    profile: String,
    server: Option<String>,
    credential: Option<String>,
    out: Out,
}

impl Ctx {
    fn load(g: &Global) -> Result<Self> {
        let config = Config::load()?;
        let profile = config.profile_name(g.profile.as_deref());
        let server = g
            .server
            .clone()
            .or_else(|| config.profiles.get(&profile).map(|p| p.server.clone()));
        let credential = g.token.clone().or_else(|| creds::load(&config, &profile));
        Ok(Self {
            config,
            profile,
            server,
            credential,
            out: Out::new(g.json, g.quiet, g.no_color),
        })
    }

    fn server(&self) -> Result<&str> {
        self.server.as_deref().ok_or_else(|| {
            usage("no server configured — run `archlink login --server <URL>` or pass --server")
        })
    }

    fn public(&self) -> Result<Client> {
        Ok(Client::new(self.server()?)?)
    }

    fn authed(&self) -> Result<Client> {
        let credential = self.credential.clone().ok_or_else(|| {
            anyhow!(CliError::NotAuthenticated(
                "not signed in — run `archlink login`, or pass --token / set ARCHLINK_TOKEN".into()
            ))
        })?;
        Ok(self.public()?.with_credential(credential))
    }
}

pub async fn run(cli: Cli) -> Result<()> {
    let ctx = Ctx::load(&cli.global)?;
    match cli.command {
        Command::Login(args) => login(ctx, args).await,
        Command::Logout => logout(ctx).await,
        Command::Whoami => whoami(&ctx).await,
        Command::Profile(cmd) => profile(ctx, cmd),
        Command::Shorten(args) => shorten(&ctx, args).await,
        Command::List(args) => list(&ctx, args).await,
        Command::Info { code } => info(&ctx, &code).await,
        Command::Stats { code, days } => stats(&ctx, &code, days).await,
        Command::Delete { code, yes } => delete(&ctx, &code, yes).await,
        Command::Open { code } => open_link(&ctx, &code),
        Command::Expand { code_or_url } => expand(&ctx, &code_or_url).await,
        Command::Health => health(&ctx).await,
        Command::Token(cmd) => token(&ctx, cmd).await,
        Command::Completions { shell } => {
            clap_complete::generate(
                shell,
                &mut Cli::command(),
                "archlink",
                &mut std::io::stdout(),
            );
            Ok(())
        }
    }
}

// --- auth -----------------------------------------------------------------------------------------

async fn login(mut ctx: Ctx, args: LoginArgs) -> Result<()> {
    let server = ctx.server()?.to_owned();
    let client = Client::new(&server)?;
    let features = client
        .features()
        .await
        .context("could not reach the server")?;
    let interactive = std::io::stdin().is_terminal();
    let google_available = features.google || features.dev_login;

    let use_google = if args.google {
        true
    } else if args.with_token.is_some() || ctx.credential.is_some() {
        false
    } else if google_available && interactive {
        let choice = Select::new()
            .with_prompt("How do you want to sign in?")
            .items([
                "Sign in with Google (browser)",
                "Paste a token or admin key",
            ])
            .default(0)
            .interact()?;
        choice == 0
    } else {
        false
    };

    let secret = if use_google {
        if !google_available {
            bail!(usage(
                "this server doesn't have Google sign-in enabled — use --with-token"
            ));
        }
        let provider = if features.google { None } else { Some("dev") };
        google_login(&client, provider, args.no_browser, &ctx.out).await?
    } else {
        let given = args
            .with_token
            .filter(|t| !t.is_empty())
            .or_else(|| ctx.credential.clone());
        match given {
            Some(t) => t,
            None if interactive => Password::new()
                .with_prompt("Token or admin key")
                .interact()?,
            None => read_stdin_line().context("expected the token on stdin")?,
        }
    };

    let me = client.clone().with_credential(secret.clone()).me().await?;
    let profile = ctx.profile.clone();
    ctx.config
        .profiles
        .entry(profile.clone())
        .or_default()
        .server = server.clone();
    if ctx.config.active_profile.is_none() {
        ctx.config.active_profile = Some(profile.clone());
    }
    let stored = creds::store(&mut ctx.config, &profile, &secret)?;
    ctx.config.save()?;
    if matches!(stored, Stored::ConfigFile) {
        warn_stderr(
            "no OS keychain available — the credential is stored in the config file (mode 0600)",
        );
    }

    if ctx.out.json {
        ctx.out.json(&me);
    } else {
        let who = me
            .user
            .as_ref()
            .map_or("admin key".to_owned(), |u| u.email.clone());
        ctx.out.say(format!(
            "{} Signed in to {} as {} (profile {profile})",
            ctx.out.ok("✓"),
            server,
            ctx.out.accent(&who)
        ));
    }
    Ok(())
}

async fn google_login(
    client: &Client,
    provider: Option<&str>,
    no_browser: bool,
    out: &Out,
) -> Result<String> {
    let pkce = Pkce::new();
    let state = oauth::random_token(16);
    let client_name = format!("archlink-cli on {}", hostname());

    let code = if no_browser {
        let url = oauth::authorize_url(client.base_url(), OOB, &pkce, &state, provider)?;
        eprintln!("Open this URL in a browser, sign in, then paste the code shown:\n\n  {url}\n");
        if std::io::stdin().is_terminal() {
            Input::<String>::new().with_prompt("Code").interact_text()?
        } else {
            read_stdin_line()?
        }
    } else {
        let loopback = Loopback::bind().await?;
        let url = oauth::authorize_url(
            client.base_url(),
            &loopback.redirect_uri,
            &pkce,
            &state,
            provider,
        )?;
        if open::that(url.as_str()).is_err() || !out.quiet {
            eprintln!("Opening your browser to sign in. If it doesn't open, visit:\n\n  {url}\n");
        }
        loopback.wait_for_code(&state, LOGIN_TIMEOUT).await?
    };
    let session = client
        .exchange_code(code.trim(), &pkce.verifier, &client_name)
        .await?;
    Ok(session.token)
}

fn hostname() -> String {
    std::env::var("HOSTNAME")
        .ok()
        .or_else(|| std::fs::read_to_string("/etc/hostname").ok())
        .map(|h| h.trim().to_owned())
        .filter(|h| !h.is_empty())
        .unwrap_or_else(|| "this computer".into())
}

fn read_stdin_line() -> Result<String> {
    let mut line = String::new();
    std::io::stdin().lock().read_line(&mut line)?;
    let line = line.trim().to_owned();
    if line.is_empty() {
        bail!(usage("no token given"));
    }
    Ok(line)
}

async fn logout(mut ctx: Ctx) -> Result<()> {
    if let (Some(secret), Some(server)) =
        (creds::load(&ctx.config, &ctx.profile), ctx.server.clone())
        && secret.starts_with("als_")
    {
        let _ = Client::new(&server)?.with_credential(secret).logout().await;
    }
    let profile = ctx.profile.clone();
    creds::forget(&mut ctx.config, &profile);
    ctx.config.save()?;
    ctx.out.say(format!("Signed out of profile {profile}"));
    Ok(())
}

async fn whoami(ctx: &Ctx) -> Result<()> {
    let me = ctx.authed()?.me().await?;
    if ctx.out.json {
        ctx.out.json(&me);
        return Ok(());
    }
    let who = me
        .user
        .as_ref()
        .map_or("admin key".to_owned(), |u| u.email.clone());
    println!("Server   {}", ctx.server()?);
    println!("Profile  {}", ctx.profile);
    println!(
        "Signed in as {} ({}){}",
        ctx.out.accent(&who),
        me.kind,
        if me.is_admin { " · admin" } else { "" }
    );
    println!("Scopes   {}", me.scopes.join(", "));
    if let Some(exp) = me.expires_at {
        println!("Expires  {}", local(exp));
    }
    Ok(())
}

fn profile(mut ctx: Ctx, cmd: ProfileCommand) -> Result<()> {
    match cmd {
        ProfileCommand::List => {
            if ctx.out.json {
                let names: Vec<_> = ctx.config.profiles.iter().map(|(n, p)| serde_json::json!({
                    "name": n, "server": p.server, "active": ctx.config.active_profile.as_deref() == Some(n.as_str())
                })).collect();
                ctx.out.json(&names);
                return Ok(());
            }
            if ctx.config.profiles.is_empty() {
                ctx.out
                    .say("No profiles yet — run `archlink login --server <URL>`.");
            }
            let mut t = ctx.out.table(&["", "Profile", "Server"]);
            for (name, p) in &ctx.config.profiles {
                let active = ctx.config.active_profile.as_deref() == Some(name.as_str());
                t.add_row(vec![
                    if active { "*".into() } else { String::new() },
                    name.clone(),
                    p.server.clone(),
                ]);
            }
            if !ctx.config.profiles.is_empty() {
                println!("{t}");
            }
        }
        ProfileCommand::Use { name } => {
            if !ctx.config.profiles.contains_key(&name) {
                bail!(usage(&format!("no profile named '{name}'")));
            }
            ctx.config.active_profile = Some(name.clone());
            ctx.config.save()?;
            ctx.out.say(format!("Now using profile {name}"));
        }
        ProfileCommand::Add { name, server } => {
            Client::new(&server)?; // validate the URL
            ctx.config.profiles.entry(name.clone()).or_default().server = server;
            if ctx.config.active_profile.is_none() {
                ctx.config.active_profile = Some(name.clone());
            }
            ctx.config.save()?;
            ctx.out.say(format!("Saved profile {name}"));
        }
        ProfileCommand::Remove { name } => {
            creds::forget(&mut ctx.config, &name);
            if ctx.config.profiles.remove(&name).is_none() {
                bail!(usage(&format!("no profile named '{name}'")));
            }
            if ctx.config.active_profile.as_deref() == Some(name.as_str()) {
                ctx.config.active_profile = ctx.config.profiles.keys().next().cloned();
            }
            ctx.config.save()?;
            ctx.out.say(format!("Removed profile {name}"));
        }
    }
    Ok(())
}

// --- links ----------------------------------------------------------------------------------------

async fn shorten(ctx: &Ctx, args: ShortenArgs) -> Result<()> {
    let (short_url, expires_at, code) = if args.guest {
        let link = ctx.public()?.create_guest_link(&args.url).await?;
        if ctx.out.json {
            ctx.out.json(&link);
        }
        (link.short_url, Some(link.expires_at), link.code)
    } else {
        let expires_at = args
            .expires
            .as_deref()
            .map(|e| parse_expiry(e, Utc::now()))
            .transpose()
            .map_err(|e| usage(&e))?;
        let link = ctx
            .authed()?
            .create_link(&LinkCreate {
                url: args.url.clone(),
                alias: args.alias,
                expires_at,
            })
            .await?;
        if ctx.out.json {
            ctx.out.json(&link);
        }
        (link.short_url, link.expires_at, link.code)
    };

    if !ctx.out.json {
        if ctx.out.quiet {
            println!("{short_url}");
        } else {
            println!("{} {}", ctx.out.ok("✓"), ctx.out.accent(&short_url));
            println!("  {}", ctx.out.dim(&format!("→ {}", args.url)));
            match expires_at {
                Some(e) => println!("  {}", ctx.out.dim(&format!("expires {}", local(e)))),
                None => println!("  {}", ctx.out.dim("never expires")),
            }
            if args.guest {
                println!(
                    "  {}",
                    ctx.out
                        .dim("guest link: no stats — sign in for permanent links and analytics")
                );
            }
        }
    }
    if args.copy {
        match arboard::Clipboard::new().and_then(|mut c| c.set_text(short_url.clone())) {
            Ok(()) => ctx
                .out
                .say(format!("  {}", ctx.out.dim("copied to clipboard"))),
            Err(e) => warn_stderr(&format!("couldn't copy to the clipboard: {e}")),
        }
    }
    if args.qr && !ctx.out.json {
        println!("{}", qr(&short_url)?);
    }
    let _ = code;
    Ok(())
}

fn qr(text: &str) -> Result<String> {
    use qrcode::render::unicode::Dense1x2;
    let code = qrcode::QrCode::new(text.as_bytes()).map_err(|e| anyhow!("QR code: {e:?}"))?;
    Ok(code.render::<Dense1x2>().quiet_zone(true).build())
}

async fn list(ctx: &Ctx, args: ListArgs) -> Result<()> {
    let client = ctx.authed()?;
    let mut params = ListParams {
        page: Some(args.page),
        size: Some(if args.all { 100 } else { args.size }),
        q: args.search.clone(),
        include_expired: args.active.then_some(false),
        owner: None,
        include_sparkline: None,
    };
    let mut page = client.list_links(&params).await?;
    let mut items = std::mem::take(&mut page.items);
    if args.all {
        while i64::from(params.page.unwrap_or(1)) < page.pages {
            params.page = Some(params.page.unwrap_or(1) + 1);
            let next = client.list_links(&params).await?;
            items.extend(next.items);
        }
    }
    if ctx.out.json {
        page.items = items;
        ctx.out.json(&page);
        return Ok(());
    }
    if items.is_empty() {
        ctx.out
            .say("No links yet — create one with `archlink shorten <URL>`.");
        return Ok(());
    }
    let mut t = ctx
        .out
        .table(&["Code", "Target", "Clicks", "Created", "Status"]);
    for l in &items {
        t.add_row(vec![
            ctx.out.accent(&l.code),
            truncate(&l.target_url, 48),
            l.click_count.to_string(),
            l.created_at
                .with_timezone(&Local)
                .format("%Y-%m-%d")
                .to_string(),
            status(ctx, l),
        ]);
    }
    println!("{t}");
    if !args.all {
        ctx.out.say(ctx.out.dim(&format!(
            "page {} of {} · {} links",
            page.page, page.pages, page.total
        )));
    }
    Ok(())
}

fn status(ctx: &Ctx, l: &Link) -> String {
    match (l.is_expired, l.expires_at) {
        (true, _) => ctx.out.dim("expired"),
        (false, Some(e)) => ctx.out.warn(&format!(
            "expires {}",
            e.with_timezone(&Local).format("%Y-%m-%d")
        )),
        (false, None) => ctx.out.ok("active"),
    }
}

fn truncate(s: &str, max: usize) -> String {
    if s.chars().count() <= max {
        s.to_owned()
    } else {
        format!("{}…", s.chars().take(max - 1).collect::<String>())
    }
}

fn local(t: DateTime<Utc>) -> String {
    t.with_timezone(&Local).format("%Y-%m-%d %H:%M").to_string()
}

async fn info(ctx: &Ctx, code: &str) -> Result<()> {
    let l = ctx.authed()?.get_link(code).await?;
    if ctx.out.json {
        ctx.out.json(&l);
        return Ok(());
    }
    println!("{}", ctx.out.accent(&l.short_url));
    println!("  Target   {}", l.target_url);
    println!("  Clicks   {}", l.click_count);
    println!("  Created  {}", local(l.created_at));
    println!("  Expires  {}", l.expires_at.map_or("never".into(), local));
    println!("  Status   {}", status(ctx, &l));
    if let Some(o) = &l.owner {
        println!("  Owner    {}", o.email);
    }
    Ok(())
}

async fn stats(ctx: &Ctx, code: &str, days: u32) -> Result<()> {
    let s = ctx.authed()?.stats(code, days).await?;
    if ctx.out.json {
        ctx.out.json(&s);
        return Ok(());
    }
    let spark: String = {
        const BARS: [char; 8] = ['▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'];
        let max = s
            .clicks_per_day
            .iter()
            .map(|d| d.clicks)
            .max()
            .unwrap_or(0)
            .max(1);
        s.clicks_per_day
            .iter()
            .map(|d| BARS[((d.clicks * 7) / max) as usize])
            .collect()
    };
    println!(
        "{}  {} clicks all-time · {} in the last {} days",
        ctx.out.accent(&s.code),
        s.total_clicks,
        s.clicks_in_range,
        days
    );
    println!("{}", ctx.out.accent(&spark));
    let section = |title: &str, rows: Vec<(String, i64, f64)>| {
        if rows.is_empty() {
            return;
        }
        let mut t = ctx.out.table(&[title, "Clicks", "%"]);
        for (name, clicks, pct) in rows {
            t.add_row(vec![name, clicks.to_string(), format!("{pct:.1}")]);
        }
        println!("{t}");
    };
    section(
        "Country",
        s.top_countries
            .iter()
            .map(|c| (c.country.clone(), c.clicks, c.percentage))
            .collect(),
    );
    section(
        "Device",
        s.devices
            .iter()
            .map(|d| (d.device.clone(), d.clicks, d.percentage))
            .collect(),
    );
    section(
        "Referrer",
        s.top_referrers
            .iter()
            .map(|r| (r.referrer.clone(), r.clicks, r.percentage))
            .collect(),
    );
    Ok(())
}

async fn delete(ctx: &Ctx, code: &str, yes: bool) -> Result<()> {
    let client = ctx.authed()?;
    if !yes {
        if !std::io::stdin().is_terminal() {
            bail!(usage(
                "refusing to delete without confirmation — pass --yes"
            ));
        }
        if !Confirm::new()
            .with_prompt(format!("Delete {code} and its click history?"))
            .default(false)
            .interact()?
        {
            return Ok(());
        }
    }
    client.delete_link(code).await?;
    if ctx.out.json {
        ctx.out.json(&serde_json::json!({ "deleted": code }));
    } else {
        ctx.out.say(format!("Deleted {code}"));
    }
    Ok(())
}

fn open_link(ctx: &Ctx, code: &str) -> Result<()> {
    let url = ctx
        .public()?
        .base_url()
        .join(code.trim_start_matches('/'))?;
    open::that(url.as_str()).with_context(|| format!("couldn't open {url}"))?;
    ctx.out.say(format!("Opened {url}"));
    Ok(())
}

async fn expand(ctx: &Ctx, code_or_url: &str) -> Result<()> {
    let client = if code_or_url.starts_with("http://") || code_or_url.starts_with("https://") {
        Client::new(code_or_url)?
    } else {
        ctx.public()?
    };
    let result = client.expand(code_or_url).await?;
    if ctx.out.json {
        ctx.out.json(&result);
    }
    match result {
        Expansion::Redirect { location } => {
            if !ctx.out.json {
                println!("{location}");
            }
            Ok(())
        }
        Expansion::Expired => Err(anyhow!(CliError::NotFound("that link has expired".into()))),
        Expansion::NotFound => Err(anyhow!(CliError::NotFound("no such short link".into()))),
    }
}

async fn health(ctx: &Ctx) -> Result<()> {
    let h = ctx.public()?.health().await?;
    if ctx.out.json {
        ctx.out.json(&h);
    } else {
        println!(
            "{} {} · version {} · database {}",
            ctx.out.ok("●"),
            ctx.server()?,
            h.version,
            h.database
        );
    }
    Ok(())
}

async fn token(ctx: &Ctx, cmd: TokenCommand) -> Result<()> {
    let client = ctx.authed()?;
    match cmd {
        TokenCommand::Create {
            name,
            scopes,
            expires,
        } => {
            let expires_at = expires
                .as_deref()
                .map(|e| parse_expiry(e, Utc::now()))
                .transpose()
                .map_err(|e| usage(&e))?;
            let scopes = scopes.iter().map(|s| s.as_str().to_owned()).collect();
            let created = client
                .create_token(&TokenCreate {
                    name,
                    scopes,
                    expires_at,
                })
                .await?;
            if ctx.out.json {
                ctx.out.json(&created);
            } else {
                println!("{}", created.token);
                ctx.out.say(
                    ctx.out
                        .warn("Copy this token now — it won't be shown again."),
                );
            }
        }
        TokenCommand::List => {
            let tokens = client.list_tokens().await?;
            if ctx.out.json {
                ctx.out.json(&tokens);
                return Ok(());
            }
            if tokens.is_empty() {
                ctx.out.say("No API tokens.");
                return Ok(());
            }
            let mut t = ctx
                .out
                .table(&["ID", "Name", "Prefix", "Scopes", "Last used", "Status"]);
            for tok in tokens {
                t.add_row(vec![
                    tok.id,
                    tok.name,
                    format!("{}…", tok.prefix),
                    tok.scopes.join(" "),
                    tok.last_used_at.map_or("never".into(), local),
                    if tok.revoked {
                        ctx.out.dim("revoked")
                    } else {
                        ctx.out.ok("active")
                    },
                ]);
            }
            println!("{t}");
        }
        TokenCommand::Revoke { id } => {
            client.revoke_token(&id).await?;
            ctx.out.say(format!("Revoked {id}"));
        }
    }
    Ok(())
}
