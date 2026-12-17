mod commands;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_store::Builder::default().build())
        .invoke_handler(tauri::generate_handler![
            commands::list_profiles,
            commands::save_profile,
            commands::delete_profile,
            commands::set_active_profile,
            commands::auth_features,
            commands::health,
            commands::login_token,
            commands::login_google,
            commands::logout,
            commands::whoami,
            commands::delete_account,
            commands::list_links,
            commands::get_link,
            commands::create_link,
            commands::delete_link,
            commands::get_stats,
            commands::get_overview,
            commands::list_tokens,
            commands::create_token,
            commands::revoke_token,
            commands::list_users,
            commands::set_user_disabled,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
