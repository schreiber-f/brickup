use std::path::{Path, PathBuf};

use anyhow::Result;

use crate::{
    api::client::RebrickableClient,
    database::{
        database::Database, repositories_bundle::Repositories, schema,
    },
    services::{
        image_service::ImageService, import_service::ImportService,
        part_service::PartService, pick_list_service::PickListService,
        set_service::SetService, user_set_service::UserSetService,
    },
    state::AppState,
};

fn load_environment() {
    if std::env::var("REBRICKABLE_API_KEY").is_ok() {
        return;
    }

    dotenvy::dotenv().ok();
    if std::env::var("REBRICKABLE_API_KEY").is_ok() {
        return;
    }

    // Im Entwicklungsmodus liegt die .env im src-tauri-Ordner, auch wenn der
    // Arbeitsordner der App woanders liegt.
    let manifest_env = Path::new(env!("CARGO_MANIFEST_DIR")).join(".env");
    let _ = dotenvy::from_path(manifest_env);
}

pub async fn initialize(data_dir: PathBuf) -> Result<AppState> {
    load_environment();
    tokio::fs::create_dir_all(&data_dir).await?;

    let db_path = data_dir.join("brickup.db");
    println!("Database: {}", db_path.display());

    let database = Database::new(&db_path).await?;
    schema::initialize(database.pool()).await?;

    let repos = Repositories::new(database.pool());

    let api_key = std::env::var("REBRICKABLE_API_KEY")
        .ok()
        .filter(|key| !key.trim().is_empty());
    let api_key_configured = api_key.is_some();
    let client = RebrickableClient::new(api_key);

    let image_service = ImageService::new(repos.clone(), data_dir.join("images")).await?;
    println!("Image directory: {}", image_service.root().display());

    let set_service = SetService::new(client, repos.clone(), database.clone());
    let import_service = ImportService::new(
        set_service.clone(),
        repos.clone(),
        database.clone(),
        image_service.clone(),
    );
    let part_service = PartService::new(repos.clone());
    let user_set_service = UserSetService::new(repos.clone());
    let pick_list_service = PickListService::new(repos, database.clone());

    Ok(AppState {
        set_service,
        import_service,
        image_service,
        part_service,
        user_set_service,
        pick_list_service,
        api_key_configured,
    })
}
