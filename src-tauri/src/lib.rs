pub mod api;
pub mod database;
pub mod dto;
pub mod init;
pub mod mapper;
pub mod services;
pub mod state;
mod commands;

use tauri::Manager;

use init::initialize;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let data_dir = app.path().app_data_dir()?;
            let state = tauri::async_runtime::block_on(initialize(data_dir)).map_err(|error| {
                std::io::Error::new(std::io::ErrorKind::Other, format!("{error:#}"))
            })?;
            app.manage(state);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::library::get_api_status,
            commands::library::get_sets,
            commands::library::get_set_parts,
            commands::library::search_sets,
            commands::library::add_set,
            commands::library::refresh_set_images,
            commands::library::set_pick_list_item,
            commands::library::set_part_picked,
            commands::library::remove_pick_list_item,
            commands::library::clear_pick_list,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
