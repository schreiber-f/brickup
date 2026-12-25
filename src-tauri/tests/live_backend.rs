use std::path::PathBuf;
use std::sync::{Arc, Mutex};

use brickup_lib::dto::ImageProgress;
use brickup_lib::init::initialize;

fn temp_data_dir(label: &str) -> PathBuf {
    let dir = std::env::temp_dir().join(format!(
        "brickup-test-{label}-{}-{}",
        std::process::id(),
        chrono::Utc::now().timestamp_nanos_opt().unwrap_or_default()
    ));
    let _ = std::fs::remove_dir_all(&dir);
    dir
}

#[tokio::test]
#[ignore = "nutzt die echte Rebrickable API und das Netzwerk"]
async fn live_search_import_progress_and_images() {
    let data_dir = temp_data_dir("live");
    let state = initialize(data_dir.clone())
        .await
        .expect("initialization must work");
    assert!(
        state.api_key_configured,
        "REBRICKABLE_API_KEY muss in src-tauri/.env stehen"
    );

    // 1. Set-Suche über die echte API
    let search = state
        .set_service
        .search_sets(Some("castle".to_string()), 1, 5, Some("-year".to_string()))
        .await
        .expect("search should succeed");
    assert!(search.count > 0);
    assert!(!search.results.is_empty());
    println!(
        "Search: {} Treffer, erster: {} – {} ({})",
        search.count, search.results[0].id, search.results[0].name, search.results[0].theme
    );
    assert!(search
        .results
        .iter()
        .any(|result| result.image_url.is_some()));
    assert!(search.results.iter().all(|result| !result.already_added));

    // 2. Set importieren (kleines Set mit Minifiguren)
    let imported = state
        .import_service
        .import_set("75372-1")
        .await
        .expect("import should succeed");
    assert_eq!(imported.set_num, "75372-1");
    assert!(!imported.name.is_empty());
    assert!(!imported.theme_name.is_empty());

    let parts = state
        .part_service
        .get_for_set("75372-1")
        .await
        .expect("parts should load");
    assert!(parts.len() > 50, "expected many part positions, got {}", parts.len());
    println!("Imported positions: {}", parts.len());
    assert!(parts.iter().any(|part| part.category_name == "Minifiguren"));
    assert!(parts.iter().any(|part| part.element_id.is_some()));
    assert!(parts.iter().any(|part| part.remote_image_url.is_some()));
    let mut ids: Vec<String> = parts
        .iter()
        .map(|part| format!("{}:{}", part.part_num, part.color_id))
        .collect();
    ids.sort();
    ids.dedup();
    assert_eq!(ids.len(), parts.len(), "positions must be unique");

    let minifig = parts
        .iter()
        .find(|part| part.category_name == "Minifiguren")
        .expect("minifig position");
    println!(
        "Minifig: {} – {} (image: {:?})",
        minifig.part_num, minifig.part_name, minifig.remote_image_url
    );

    let sets = state.set_service.list_user_sets().await.unwrap();
    assert_eq!(sets.len(), 1);
    assert_eq!(sets[0].set_num, "75372-1");
    assert!(sets[0].item_count as usize == parts.len());
    assert!(sets[0].images_pending > 0);
    assert_eq!(sets[0].pick_count, 0);

    // Suche zeigt das importierte Set als vorhanden
    let search_again = state
        .set_service
        .search_sets(Some("75372-1".to_string()), 1, 5, None)
        .await
        .unwrap();
    assert!(search_again
        .results
        .iter()
        .any(|result| result.id == "75372-1" && result.already_added));

    // 3. Suchliste und Fortschritt
    let target = parts
        .iter()
        .find(|part| part.quantity > 1 && part.remote_image_url.is_some())
        .expect("target part");
    let total = target.quantity + target.spare;

    state
        .pick_list_service
        .set_listed("75372-1", &target.part_num, target.color_id as u32, true)
        .await
        .unwrap();
    let parts = state.part_service.get_for_set("75372-1").await.unwrap();
    let updated = parts
        .iter()
        .find(|part| part.part_num == target.part_num && part.color_id == target.color_id)
        .unwrap();
    assert!(updated.listed);
    assert_eq!(updated.built_quantity, 0);

    state
        .pick_list_service
        .set_picked("75372-1", &target.part_num, target.color_id as u32, 2)
        .await
        .unwrap();
    state
        .pick_list_service
        .set_picked("75372-1", &target.part_num, target.color_id as u32, 99)
        .await
        .unwrap();
    let parts = state.part_service.get_for_set("75372-1").await.unwrap();
    let updated = parts
        .iter()
        .find(|part| part.part_num == target.part_num && part.color_id == target.color_id)
        .unwrap();
    assert_eq!(updated.built_quantity, total, "quantity must clamp to total");
    assert!(updated.listed);

    let sets = state.set_service.list_user_sets().await.unwrap();
    assert_eq!(sets[0].pick_count, 1);
    assert_eq!(sets[0].built_quantity, total);

    state
        .pick_list_service
        .remove_item("75372-1", &target.part_num, target.color_id as u32)
        .await
        .unwrap();
    let parts = state.part_service.get_for_set("75372-1").await.unwrap();
    let updated = parts
        .iter()
        .find(|part| part.part_num == target.part_num && part.color_id == target.color_id)
        .unwrap();
    assert!(!updated.listed);
    assert_eq!(updated.built_quantity, 0);

    // 4. Bilder im Hintergrund laden
    let events: Arc<Mutex<Vec<ImageProgress>>> = Arc::new(Mutex::new(Vec::new()));
    let events_for_callback = events.clone();
    let total_jobs = state
        .image_service
        .cache_missing_for_set(
            "75372-1",
            Arc::new(move |progress| {
                events_for_callback.lock().unwrap().push(progress);
            }),
        )
        .await
        .unwrap();
    assert!(total_jobs > 10, "expected image jobs, got {total_jobs}");
    let last = events.lock().unwrap().last().cloned().expect("progress event");
    println!(
        "Images: total={} done={} failed={} finished={}",
        last.total, last.done, last.failed, last.finished
    );
    assert!(last.finished);
    assert_eq!(last.done, total_jobs);
    assert_eq!(last.failed, 0, "all image downloads should succeed");

    let sets = state.set_service.list_user_sets().await.unwrap();
    assert_eq!(sets[0].images_pending, 0);
    let set_image = sets[0]
        .local_image_path
        .as_ref()
        .expect("set image path must be stored");
    assert!(std::path::Path::new(set_image).is_file(), "set image file missing");

    let parts = state.part_service.get_for_set("75372-1").await.unwrap();
    let with_remote = parts
        .iter()
        .filter(|part| part.remote_image_url.is_some())
        .count();
    let with_local = parts
        .iter()
        .filter(|part| part.remote_image_url.is_some() && part.local_image_path.is_some())
        .count();
    println!("Part images cached: {with_local}/{with_remote}");
    assert_eq!(with_local, with_remote, "all parts with image URL need local files");
    for part in parts.iter().filter(|part| part.remote_image_url.is_some()) {
        let path = part.local_image_path.as_ref().unwrap();
        assert!(
            std::path::Path::new(path).is_file(),
            "part image missing for {}:{} -> {path}",
            part.part_num,
            part.color_id
        );
    }
    let minifig_local = parts
        .iter()
        .find(|part| part.category_name == "Minifiguren")
        .and_then(|part| part.local_image_path.clone())
        .expect("minifig image must be cached");
    assert!(std::path::Path::new(&minifig_local).is_file());

    drop(state);
    let _ = std::fs::remove_dir_all(&data_dir);
}
