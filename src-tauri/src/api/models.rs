use serde::Deserialize;
use strum::Display;

#[derive(Debug, Clone, Deserialize)]
pub struct Paginated<T> {
    pub count: u32,
    pub next: Option<String>,
    pub previous: Option<String>,
    pub results: Vec<T>,
}

pub type SearchResponse = Paginated<SetSummary>;
pub type SetPartsResponse = Paginated<SetPart>;
pub type MinifigsResponse = Paginated<Minifig>;
pub type ThemesResponse = Paginated<Theme>;
pub type PartCategoriesResponse = Paginated<PartCategory>;

#[derive(Debug, Clone, Deserialize)]
pub struct SetSummary {
    pub set_num: String,
    pub name: String,
    pub year: u16,
    pub theme_id: u32,
    pub num_parts: u32,

    pub set_img_url: Option<String>,

    #[serde(default)]
    pub set_url: String,

    #[serde(default)]
    pub last_modified_dt: String,
}

#[derive(Debug, Clone, Copy, Display)]
pub enum Ordering {
    #[strum(serialize = "year")]
    Year,
    #[strum(serialize = "-year")]
    YearDesc,
    #[strum(serialize = "num_parts")]
    Parts,
    #[strum(serialize = "-num_parts")]
    PartsDesc,
    #[strum(serialize = "name")]
    Name,
    #[strum(serialize = "-name")]
    NameDesc,
}

#[derive(Debug)]
pub struct SearchSetsRequest {
    pub search: Option<String>,
    pub page: u32,
    pub page_size: u32,

    pub theme_id: Option<u32>,

    pub min_year: Option<u16>,
    pub max_year: Option<u16>,

    pub min_parts: Option<u32>,
    pub max_parts: Option<u32>,

    pub ordering: Option<Ordering>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct SetPart {
    pub set_num: String,

    pub quantity: u32,

    pub is_spare: bool,

    pub element_id: Option<String>,

    pub part: Part,
    pub color: Color,
}

#[derive(Debug, Clone, Deserialize)]
pub struct Part {
    pub part_num: String,

    pub name: String,

    pub part_cat_id: u32,

    #[serde(default)]
    pub category_name: String,

    pub part_img_url: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct Color {
    pub id: u32,

    pub name: String,

    pub rgb: String,

    pub is_trans: bool,
}

#[derive(Debug, Clone, Deserialize)]
pub struct Minifig {
    pub set_num: String,
    pub set_name: String,
    pub quantity: u32,
    pub set_img_url: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct Theme {
    pub id: u32,
    pub name: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct PartCategory {
    pub id: u32,
    pub name: String,
}
