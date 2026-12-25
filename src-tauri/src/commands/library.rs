use std::sync::Arc;

use tauri::{AppHandle, Emitter, State};

use crate::dto::{ImageProgress, PartDto, SetDto, SetSearchResponseDto};
use crate::state::AppState;

fn to_error(error: anyhow::Error) -> String {
    format!("{error:#}")
}

fn validate_set_num(set_num: &str) -> Result<String, String> {
    let cleaned = set_num.trim();
    if cleaned.is_empty() {
        return Err("Bitte eine Set-Nummer angeben.".to_string());
    }
    if cleaned.len() > 48
        || !cleaned
            .chars()
            .all(|character| character.is_ascii_alphanumeric() || matches!(character, '-' | '_' | '.'))
    {
        return Err(
            "Ungültige Set-Nummer. Erlaubt sind Buchstaben, Zahlen, '-', '_' und '.'.".to_string(),
        );
    }
    Ok(cleaned.to_string())
}

fn spawn_image_task(app: AppHandle, state: AppState, set_num: String) {
    tauri::async_runtime::spawn(async move {
        let emitter = app.clone();
        let on_progress = Arc::new(move |progress: ImageProgress| {
            let _ = emitter.emit("image-progress", progress);
        });

        if let Err(error) = state
            .image_service
            .cache_missing_for_set(&set_num, on_progress)
            .await
        {
            eprintln!("Bild-Hintergrundtask für {set_num} fehlgeschlagen: {error:#}");
        }
    });
}

#[tauri::command]
pub async fn get_api_status(state: State<'_, AppState>) -> Result<bool, String> {
    Ok(state.api_key_configured)
}

#[tauri::command]
pub async fn get_sets(state: State<'_, AppState>) -> Result<Vec<SetDto>, String> {
    let sets = state
        .user_set_service
        .get_all()
        .await
        .map_err(to_error)?;
    Ok(sets.into_iter().map(SetDto::from).collect())
}

#[tauri::command]
pub async fn get_set_parts(
    state: State<'_, AppState>,
    set_num: String,
) -> Result<Vec<PartDto>, String> {
    let parts = state
        .part_service
        .get_for_set(&set_num)
        .await
        .map_err(to_error)?;
    Ok(parts.into_iter().map(PartDto::from).collect())
}

#[tauri::command]
pub async fn search_sets(
    state: State<'_, AppState>,
    query: Option<String>,
    page: Option<u32>,
    page_size: Option<u32>,
    ordering: Option<String>,
) -> Result<SetSearchResponseDto, String> {
    state
        .set_service
        .search_sets(query, page.unwrap_or(1), page_size.unwrap_or(12), ordering)
        .await
        .map_err(to_error)
}

#[tauri::command]
pub async fn add_set(
    app: AppHandle,
    state: State<'_, AppState>,
    set_num: String,
) -> Result<SetDto, String> {
    let set_num = validate_set_num(&set_num)?;
    let imported = state
        .import_service
        .import_set(&set_num)
        .await
        .map_err(to_error)?;

    let complete = state
        .user_set_service
        .get(&imported.set_num)
        .await
        .map_err(to_error)?
        .ok_or_else(|| "Set konnte nach dem Import nicht geladen werden.".to_string())?;

    spawn_image_task(app, state.inner().clone(), imported.set_num);

    Ok(SetDto::from(complete))
}

#[tauri::command]
pub async fn refresh_set_images(
    app: AppHandle,
    state: State<'_, AppState>,
    set_num: String,
) -> Result<(), String> {
    let set_num = validate_set_num(&set_num)?;
    let exists = state
        .user_set_service
        .exists(&set_num)
        .await
        .map_err(to_error)?;
    if !exists {
        return Err("Das Set ist nicht in deiner Sammlung.".to_string());
    }
    spawn_image_task(app, state.inner().clone(), set_num);
    Ok(())
}

#[tauri::command]
pub async fn set_pick_list_item(
    state: State<'_, AppState>,
    set_num: String,
    part_num: String,
    color_id: u32,
    listed: bool,
) -> Result<(), String> {
    state
        .pick_list_service
        .set_listed(&set_num, &part_num, color_id, listed)
        .await
        .map_err(to_error)
}

#[tauri::command]
pub async fn set_part_picked(
    state: State<'_, AppState>,
    set_num: String,
    part_num: String,
    color_id: u32,
    quantity: i64,
) -> Result<(), String> {
    state
        .pick_list_service
        .set_picked(&set_num, &part_num, color_id, quantity)
        .await
        .map_err(to_error)
}

#[tauri::command]
pub async fn remove_pick_list_item(
    state: State<'_, AppState>,
    set_num: String,
    part_num: String,
    color_id: u32,
) -> Result<(), String> {
    state
        .pick_list_service
        .remove_item(&set_num, &part_num, color_id)
        .await
        .map_err(to_error)
}

#[tauri::command]
pub async fn clear_pick_list(
    state: State<'_, AppState>,
    set_num: String,
) -> Result<(), String> {
    state
        .pick_list_service
        .clear(&set_num)
        .await
        .map_err(to_error)
}
