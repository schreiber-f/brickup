use std::collections::HashMap;
use std::sync::Arc;
use std::time::Duration;

use anyhow::{anyhow, bail, Context, Result};
use reqwest::{Client, StatusCode};
use serde::de::DeserializeOwned;
use tokio::sync::OnceCell;

use crate::api::models::{
    Color, Minifig, Paginated, Part, PartCategory, SearchResponse, SearchSetsRequest, SetPart,
    SetSummary, Theme,
};

const BASE_URL: &str = "https://rebrickable.com/api/v3";
const MINIFIG_COLOR_ID: u32 = 1_000_000;
const MINIFIG_CATEGORY_ID: u32 = 0;

#[derive(Clone)]
pub struct RebrickableClient {
    client: Client,
    api_key: Option<String>,
    themes: Arc<OnceCell<HashMap<u32, String>>>,
    categories: Arc<OnceCell<HashMap<u32, String>>>,
}

fn encode_segment(value: &str) -> String {
    let mut out = String::with_capacity(value.len());
    for byte in value.bytes() {
        if byte.is_ascii_alphanumeric() || matches!(byte, b'-' | b'_' | b'.' | b'~') {
            out.push(byte as char);
        } else {
            out.push_str(&format!("%{byte:02X}"));
        }
    }
    out
}

fn friendly_error(status: StatusCode, body: &str) -> String {
    match status.as_u16() {
        401 | 403 => {
            "Rebrickable hat den API-Schlüssel abgelehnt. Prüfe REBRICKABLE_API_KEY in src-tauri/.env.".to_string()
        }
        404 => "Das Set wurde bei Rebrickable nicht gefunden.".to_string(),
        429 => {
            "Rebrickable begrenzt gerade die Anfragen. Versuche es in ein paar Sekunden noch einmal."
                .to_string()
        }
        code => {
            let snippet: String = body.chars().take(160).collect();
            format!("Rebrickable meldet einen Fehler ({code}). {snippet}")
        }
    }
}

impl RebrickableClient {
    pub fn new(api_key: Option<String>) -> Self {
        let api_key = api_key
            .map(|key| key.trim().to_string())
            .filter(|key| !key.is_empty());
        let client = Client::builder()
            .timeout(Duration::from_secs(45))
            .connect_timeout(Duration::from_secs(12))
            .user_agent("BrickUp/0.1")
            .build()
            .unwrap_or_else(|_| Client::new());

        Self {
            client,
            api_key,
            themes: Arc::new(OnceCell::new()),
            categories: Arc::new(OnceCell::new()),
        }
    }

    pub fn has_api_key(&self) -> bool {
        self.api_key.is_some()
    }

    async fn fetch_page<T: DeserializeOwned>(
        &self,
        path: &str,
        query: &[(&str, String)],
    ) -> Result<T> {
        let api_key = self.api_key.as_deref().ok_or_else(|| {
            anyhow!(
                "Kein Rebrickable API-Schlüssel gesetzt. Trage REBRICKABLE_API_KEY in src-tauri/.env ein."
            )
        })?;

        let url = format!("{BASE_URL}{path}");
        let query: Vec<(String, String)> = query
            .iter()
            .map(|(key, value)| ((*key).to_string(), value.clone()))
            .collect();
        let response = self
            .client
            .get(url)
            .header("Authorization", format!("key {api_key}"))
            .query(&query)
            .send()
            .await
            .context("Rebrickable ist nicht erreichbar. Prüfe die Internetverbindung.")?;

        let status = response.status();
        if !status.is_success() {
            let body = response.text().await.unwrap_or_default();
            bail!(friendly_error(status, &body));
        }

        response
            .json::<T>()
            .await
            .context("Rebrickable hat eine unerwartete Antwort geliefert.")
    }

    async fn collect_pages<T: DeserializeOwned>(
        &self,
        path: &str,
        base_query: &[(&str, String)],
        page_size: u32,
    ) -> Result<Vec<T>> {
        let mut items = Vec::new();
        let mut page = 1u32;

        loop {
            let mut query = base_query.to_vec();
            query.push(("page", page.to_string()));
            query.push(("page_size", page_size.to_string()));

            let response = self.fetch_page::<Paginated<T>>(path, &query).await?;
            items.extend(response.results);

            if response.next.is_none() || page >= 200 {
                break;
            }
            page += 1;
        }

        Ok(items)
    }

    pub async fn search_sets(&self, request: &SearchSetsRequest) -> Result<SearchResponse> {
        let mut query: Vec<(&str, String)> = vec![
            ("page", request.page.max(1).to_string()),
            ("page_size", request.page_size.clamp(1, 100).to_string()),
        ];

        if let Some(search) = &request.search {
            query.push(("search", search.clone()));
        }
        if let Some(theme) = request.theme_id {
            query.push(("theme_id", theme.to_string()));
        }
        if let Some(year) = request.min_year {
            query.push(("min_year", year.to_string()));
        }
        if let Some(year) = request.max_year {
            query.push(("max_year", year.to_string()));
        }
        if let Some(parts) = request.min_parts {
            query.push(("min_parts", parts.to_string()));
        }
        if let Some(parts) = request.max_parts {
            query.push(("max_parts", parts.to_string()));
        }
        if let Some(ordering) = request.ordering {
            query.push(("ordering", ordering.to_string()));
        }

        self.fetch_page::<SearchResponse>("/lego/sets/", &query)
            .await
    }

    pub async fn get_set(&self, set_num: &str) -> Result<SetSummary> {
        let path = format!("/lego/sets/{}/", encode_segment(set_num));
        self.fetch_page::<SetSummary>(&path, &[]).await
    }

    pub async fn get_themes(&self) -> Result<HashMap<u32, String>> {
        let themes = self
            .themes
            .get_or_try_init(|| async {
                let themes = self
                    .collect_pages::<Theme>("/lego/themes/", &[], 1000)
                    .await?;
                Ok::<_, anyhow::Error>(
                    themes
                        .into_iter()
                        .map(|theme| (theme.id, theme.name))
                        .collect(),
                )
            })
            .await?;
        Ok(themes.clone())
    }

    pub async fn get_theme_name(&self, theme_id: u32) -> String {
        self.get_themes()
            .await
            .ok()
            .and_then(|themes| themes.get(&theme_id).cloned())
            .unwrap_or_else(|| format!("Thema {theme_id}"))
    }

    pub async fn get_part_categories(&self) -> Result<HashMap<u32, String>> {
        let categories = self
            .categories
            .get_or_try_init(|| async {
                let categories = self
                    .collect_pages::<PartCategory>("/lego/part_categories/", &[], 1000)
                    .await?;
                Ok::<_, anyhow::Error>(
                    categories
                        .into_iter()
                        .map(|category| (category.id, category.name))
                        .collect(),
                )
            })
            .await?;
        Ok(categories.clone())
    }

    pub async fn get_set_parts(&self, set_num: &str) -> Result<Vec<SetPart>> {
        let encoded = encode_segment(set_num);
        let parts_path = format!("/lego/sets/{encoded}/parts/");
        let mut parts = self
            .collect_pages::<SetPart>(
                &parts_path,
                &[("inc_part_details", "1".to_string())],
                1000,
            )
            .await?;

        let categories = self.get_part_categories().await.unwrap_or_default();
        for item in &mut parts {
            item.part.category_name = categories
                .get(&item.part.part_cat_id)
                .cloned()
                .unwrap_or_else(|| format!("Kategorie {}", item.part.part_cat_id));
        }

        let minifigs_path = format!("/lego/sets/{encoded}/minifigs/");
        let minifigs = self
            .collect_pages::<Minifig>(&minifigs_path, &[], 1000)
            .await
            .unwrap_or_default();

        for minifig in minifigs {
            if minifig.quantity == 0 || minifig.set_num.trim().is_empty() {
                continue;
            }

            parts.push(SetPart {
                set_num: set_num.to_string(),
                quantity: minifig.quantity,
                is_spare: false,
                element_id: None,
                part: Part {
                    part_num: minifig.set_num.clone(),
                    name: if minifig.set_name.trim().is_empty() {
                        minifig.set_num
                    } else {
                        minifig.set_name
                    },
                    part_cat_id: MINIFIG_CATEGORY_ID,
                    category_name: "Minifiguren".to_string(),
                    part_img_url: minifig.set_img_url,
                },
                color: Color {
                    id: MINIFIG_COLOR_ID,
                    name: "Minifigur".to_string(),
                    rgb: "F5CD2F".to_string(),
                    is_trans: false,
                },
            });
        }

        Ok(parts)
    }
}
