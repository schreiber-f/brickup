use anyhow::Result;

use crate::api::client::RebrickableClient;
use crate::api::models::{
    Ordering, SearchSetsRequest, SetPart, SetSummary,
};
use crate::database::database::Database;
use crate::database::models::{BuildStatus, DbCompleteUserSet, DbSet};
use crate::database::repositories_bundle::Repositories;
use crate::dto::{
    SetSearchResponseDto, SetSearchResultDto,
};

#[derive(Clone)]
pub struct SetService {
    client: RebrickableClient,
    repos: Repositories,
    database: Database,
}

fn parse_ordering(value: Option<&str>, has_query: bool) -> Option<Ordering> {
    match value.unwrap_or("") {
        "year" => Some(Ordering::Year),
        "-year" => Some(Ordering::YearDesc),
        "num_parts" => Some(Ordering::Parts),
        "-num_parts" => Some(Ordering::PartsDesc),
        "name" => Some(Ordering::Name),
        "-name" => Some(Ordering::NameDesc),
        "relevance" => None,
        "" if has_query => None,
        _ => Some(Ordering::YearDesc),
    }
}

impl SetService {
    pub fn new(client: RebrickableClient, repos: Repositories, database: Database) -> Self {
        Self {
            client,
            repos,
            database,
        }
    }

    // -------------------------
    // Rebrickable API
    // -------------------------

    pub async fn search_sets(
        &self,
        query: Option<String>,
        page: u32,
        page_size: u32,
        ordering: Option<String>,
    ) -> Result<SetSearchResponseDto> {
        let search = query
            .map(|value| value.trim().to_string())
            .filter(|value| !value.is_empty());
        let has_query = search.is_some();
        let page = page.max(1);
        let page_size = page_size.clamp(1, 50);

        let request = SearchSetsRequest {
            search,
            page,
            page_size,
            theme_id: None,
            min_year: None,
            max_year: None,
            min_parts: None,
            max_parts: None,
            ordering: parse_ordering(ordering.as_deref(), has_query),
        };

        let raw = self.client.search_sets(&request).await?;
        let themes = self.client.get_themes().await.unwrap_or_default();
        let mut results = Vec::with_capacity(raw.results.len());

        for set in raw.results {
            let already_added = self
                .repos
                .user_sets
                .exists(&set.set_num)
                .await
                .unwrap_or(false);
            let theme = themes
                .get(&set.theme_id)
                .cloned()
                .unwrap_or_else(|| format!("Thema {}", set.theme_id));

            results.push(SetSearchResultDto {
                id: set.set_num,
                name: set.name,
                year: set.year,
                theme_id: set.theme_id,
                theme,
                total_parts: set.num_parts,
                image_url: set.set_img_url,
                set_url: set.set_url,
                already_added,
            });
        }

        Ok(SetSearchResponseDto {
            count: raw.count,
            page,
            page_size,
            results,
        })
    }

    pub async fn get_details(&self, set_num: &str) -> Result<SetSummary> {
        self.client.get_set(set_num).await
    }

    pub async fn get_parts(&self, set_num: &str) -> Result<Vec<SetPart>> {
        self.client.get_set_parts(set_num).await
    }

    pub async fn theme_name(&self, theme_id: u32) -> String {
        self.client.get_theme_name(theme_id).await
    }

    // -------------------------
    // Database
    // -------------------------

    pub async fn list_user_sets(&self) -> Result<Vec<DbCompleteUserSet>> {
        self.repos.user_sets.get_all_complete().await
    }

    pub async fn get_user_set(&self, set_num: &str) -> Result<Option<DbCompleteUserSet>> {
        self.repos.user_sets.get_complete(set_num).await
    }

    pub async fn get_imported_set(&self, set_num: &str) -> Result<Option<DbSet>> {
        self.repos.sets.get(set_num).await
    }

    pub async fn is_imported(&self, set_num: &str) -> Result<bool> {
        self.repos.sets.exists(set_num).await
    }

    pub async fn update_status(&self, set_num: &str, status: BuildStatus) -> Result<()> {
        let mut tx = self.database.pool().begin().await?;
        self.repos
            .user_sets
            .update_status(set_num, status, &mut tx)
            .await?;
        tx.commit().await?;
        Ok(())
    }

    /// Entfernt ein Set aus der Sammlung. Die importierten Stammdaten bleiben erhalten.
    pub async fn delete_set(&self, set_num: &str) -> Result<()> {
        let mut tx = self.database.pool().begin().await?;
        self.repos.user_sets.delete_user_set(set_num, &mut tx).await?;
        tx.commit().await?;
        Ok(())
    }
}
