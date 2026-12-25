use std::sync::Arc;

use anyhow::Result;

use crate::database::database::Database;
use crate::database::models::{BuildStatus, DbSet};
use crate::database::repositories_bundle::Repositories;
use crate::mapper::api_mapper::*;
use crate::services::image_service::ImageService;
use crate::services::set_service::SetService;

#[derive(Clone)]
pub struct ImportService {
    set_service: SetService,
    repos: Repositories,
    database: Database,
    image_service: ImageService,
}

impl ImportService {
    pub fn new(
        set_service: SetService,
        repos: Repositories,
        database: Database,
        image_service: ImageService,
    ) -> Self {
        Self {
            set_service,
            repos,
            database,
            image_service,
        }
    }

    /// Lädt Set, Teile, Farben und Minifiguren von Rebrickable und speichert sie in der Datenbank.
    pub async fn import_set(&self, set_num: &str) -> Result<DbSet> {
        let summary = self.set_service.get_details(set_num).await?;
        let parts = self.set_service.get_parts(set_num).await?;
        let theme_name = self.set_service.theme_name(summary.theme_id).await;

        let db_set = map_set(&summary, &theme_name);
        let db_parts = map_parts(&parts);
        let db_colors = map_colors(&parts);
        let db_variants = map_part_variants(&parts);
        let db_set_parts = map_set_parts(&parts);

        let mut tx = self.database.pool().begin().await?;

        self.repos.parts.upsert_many(&db_parts, &mut tx).await?;
        self.repos.colors.upsert_many(&db_colors, &mut tx).await?;
        self.repos
            .variants
            .upsert_many(&db_variants, &mut tx)
            .await?;
        self.repos.sets.upsert(&db_set, &mut tx).await?;
        self.repos
            .set_parts
            .replace_for_set(&db_set.set_num, &db_set_parts, &mut tx)
            .await?;
        self.repos
            .user_sets
            .upsert_if_missing(
                &db_set.set_num,
                BuildStatus::Planned,
                &chrono::Utc::now().to_rfc3339(),
                &mut tx,
            )
            .await?;

        tx.commit().await?;

        Ok(db_set)
    }

    /// Importiert ein Set und lädt alle Bilder im selben Task herunter (für Tests und CLI).
    pub async fn import_set_complete(&self, set_num: &str) -> Result<DbSet> {
        let db_set = self.import_set(set_num).await?;
        self.image_service
            .cache_missing_for_set(&db_set.set_num, Arc::new(|_| {}))
            .await?;
        Ok(db_set)
    }
}
