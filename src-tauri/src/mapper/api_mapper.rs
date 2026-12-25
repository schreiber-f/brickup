use std::collections::HashMap;

use crate::api::models::*;
use crate::database::models::*;

pub fn map_set(set: &SetSummary, theme_name: &str) -> DbSet {
    DbSet {
        set_num: set.set_num.clone(),
        name: set.name.clone(),
        year: set.year,
        theme_id: set.theme_id,
        theme_name: theme_name.to_string(),
        num_parts: set.num_parts,
        remote_image_url: set.set_img_url.clone(),
        local_image_path: None,
        set_url: set.set_url.clone(),
        last_modified: set.last_modified_dt.clone(),
    }
}

pub fn map_parts(parts: &[SetPart]) -> Vec<DbPart> {
    let mut unique: HashMap<String, DbPart> = HashMap::new();

    for item in parts {
        unique.insert(
            item.part.part_num.clone(),
            DbPart {
                part_num: item.part.part_num.clone(),
                name: item.part.name.clone(),
                category_id: item.part.part_cat_id,
                category_name: item.part.category_name.clone(),
            },
        );
    }

    unique.into_values().collect()
}

pub fn map_colors(parts: &[SetPart]) -> Vec<DbColor> {
    let mut unique: HashMap<u32, DbColor> = HashMap::new();

    for item in parts {
        unique.insert(
            item.color.id,
            DbColor {
                id: item.color.id,
                name: item.color.name.clone(),
                rgb: item.color.rgb.clone(),
                is_trans: item.color.is_trans,
            },
        );
    }

    unique.into_values().collect()
}

pub fn map_part_variants(parts: &[SetPart]) -> Vec<DbPartVariant> {
    let mut unique: HashMap<(String, u32), DbPartVariant> = HashMap::new();

    for item in parts {
        let key = (item.part.part_num.clone(), item.color.id);
        let image_url = item
            .part
            .part_img_url
            .clone()
            .filter(|url| !url.trim().is_empty());

        unique
            .entry(key)
            .and_modify(|existing| {
                if existing.remote_image_url.is_none() && image_url.is_some() {
                    existing.remote_image_url = image_url.clone();
                }
                if existing.element_id.is_none() && item.element_id.is_some() {
                    existing.element_id = item.element_id.clone();
                }
            })
            .or_insert(DbPartVariant {
                part_num: item.part.part_num.clone(),
                color_id: item.color.id,
                element_id: item.element_id.clone(),
                remote_image_url: image_url,
                local_image_path: None,
            });
    }

    unique.into_values().collect()
}

pub fn map_set_parts(parts: &[SetPart]) -> Vec<DbSetPart> {
    let mut unique: HashMap<(String, u32, bool), DbSetPart> = HashMap::new();

    for item in parts {
        let key = (item.part.part_num.clone(), item.color.id, item.is_spare);

        unique
            .entry(key)
            .and_modify(|existing| {
                existing.quantity = existing.quantity.saturating_add(item.quantity);
                if existing.element_id.is_none() && item.element_id.is_some() {
                    existing.element_id = item.element_id.clone();
                }
            })
            .or_insert(DbSetPart {
                set_num: item.set_num.clone(),
                part_num: item.part.part_num.clone(),
                color_id: item.color.id,
                element_id: item.element_id.clone(),
                quantity: item.quantity,
                is_spare: item.is_spare,
            });
    }

    unique.into_values().collect()
}
