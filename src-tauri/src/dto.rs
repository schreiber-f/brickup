use serde::Serialize;

use crate::database::models::{DbCompletePart, DbCompleteUserSet};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SetDto {
    pub id: String,
    pub name: String,
    pub year: i32,
    pub theme_id: i32,
    pub theme: String,
    pub total_parts: i32,
    pub local_image_path: Option<String>,
    pub remote_image_url: Option<String>,
    pub status: String,
    pub added_at: String,
    pub built_quantity: i32,
    pub total_quantity: i32,
    pub pick_count: i64,
    pub item_count: i64,
    pub images_pending: i64,
}

fn hex_color(rgb: &str) -> String {
    let clean = rgb.trim().trim_start_matches('#');
    if clean.is_empty() {
        "#94a3b8".to_string()
    } else {
        format!("#{}", clean.to_uppercase())
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PartDto {
    pub id: String,
    pub part_num: String,
    pub name: String,
    pub element_id: Option<String>,
    pub category_id: i32,
    pub category: String,
    pub color_id: String,
    pub color_name: String,
    pub color_hex: String,
    pub color_transparent: bool,
    pub quantity: i32,
    pub spare: i32,
    pub picked: i32,
    pub listed: bool,
    pub local_image_path: Option<String>,
    pub remote_image_url: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SetSearchResultDto {
    pub id: String,
    pub name: String,
    pub year: u16,
    pub theme_id: u32,
    pub theme: String,
    pub total_parts: u32,
    pub image_url: Option<String>,
    pub set_url: String,
    pub already_added: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SetSearchResponseDto {
    pub count: u32,
    pub page: u32,
    pub page_size: u32,
    pub results: Vec<SetSearchResultDto>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ImageProgress {
    pub set_num: String,
    pub total: u32,
    pub done: u32,
    pub failed: u32,
    pub finished: bool,
}

impl From<DbCompleteUserSet> for SetDto {
    fn from(set: DbCompleteUserSet) -> Self {
        let theme = if set.theme_name.trim().is_empty() {
            format!("Thema {}", set.theme_id)
        } else {
            set.theme_name
        };

        Self {
            id: set.set_num,
            name: set.name,
            year: set.year,
            theme_id: set.theme_id,
            theme,
            total_parts: set.num_parts,
            local_image_path: set.local_image_path,
            remote_image_url: set.remote_image_url,
            status: set.status,
            added_at: set.added_at,
            built_quantity: set.built_quantity,
            total_quantity: set.total_quantity,
            pick_count: set.pick_count,
            item_count: set.item_count,
            images_pending: set.images_pending,
        }
    }
}

impl From<DbCompletePart> for PartDto {
    fn from(part: DbCompletePart) -> Self {
        let category = if part.category_name.trim().is_empty() {
            format!("Kategorie {}", part.category_id)
        } else {
            part.category_name
        };

        Self {
            id: format!("{}:{}", part.part_num, part.color_id),
            part_num: part.part_num,
            name: part.part_name,
            element_id: part.element_id,
            category_id: part.category_id,
            category,
            color_id: part.color_id.to_string(),
            color_name: part.color_name,
            color_hex: hex_color(&part.color_rgb),
            color_transparent: part.color_is_trans,
            quantity: part.quantity,
            spare: part.spare,
            picked: part.built_quantity,
            listed: part.listed,
            local_image_path: part.local_image_path,
            remote_image_url: part.remote_image_url,
        }
    }
}
