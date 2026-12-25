use std::convert::TryFrom;

use strum::Display;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Display)]
pub enum BuildStatus {
    Planned,
    Building,
    Completed,
    Paused,
}

impl BuildStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Planned => "planned",
            Self::Building => "building",
            Self::Paused => "paused",
            Self::Completed => "completed",
        }
    }
}

impl TryFrom<String> for BuildStatus {
    type Error = String;

    fn try_from(value: String) -> Result<Self, Self::Error> {
        match value.as_str() {
            "planned" => Ok(Self::Planned),
            "building" => Ok(Self::Building),
            "completed" => Ok(Self::Completed),
            "paused" => Ok(Self::Paused),
            _ => Err(format!("Unbekannter Status: {}", value)),
        }
    }
}

#[derive(Debug, Clone, sqlx::FromRow)]
pub struct DbSet {
    pub set_num: String,
    pub name: String,
    pub year: u16,
    pub theme_id: u32,
    pub theme_name: String,
    pub num_parts: u32,

    pub remote_image_url: Option<String>,
    pub local_image_path: Option<String>,

    pub set_url: String,
    pub last_modified: String,
}

#[derive(Debug, Clone, sqlx::FromRow)]
pub struct DbPart {
    pub part_num: String,
    pub name: String,
    pub category_id: u32,
    pub category_name: String,
}

#[derive(Debug, Clone, sqlx::FromRow)]
pub struct DbColor {
    pub id: u32,
    pub name: String,
    pub rgb: String,
    pub is_trans: bool,
}

#[derive(Debug, Clone, sqlx::FromRow)]
pub struct DbPartVariant {
    pub part_num: String,
    pub color_id: u32,
    pub element_id: Option<String>,
    pub remote_image_url: Option<String>,
    pub local_image_path: Option<String>,
}

#[derive(Debug, Clone, sqlx::FromRow)]
pub struct DbSetPart {
    pub set_num: String,
    pub part_num: String,
    pub color_id: u32,
    pub element_id: Option<String>,
    pub quantity: u32,
    pub is_spare: bool,
}

#[derive(Debug, Clone, sqlx::FromRow)]
pub struct DbUserSet {
    pub set_num: String,

    #[sqlx(try_from = "String")]
    pub status: BuildStatus,

    pub added_at: String,
    pub started_at: Option<String>,
    pub completed_at: Option<String>,
}

#[derive(Debug, Clone, sqlx::FromRow)]
pub struct DbCompletePart {
    #[allow(dead_code)]
    pub set_num: String,

    pub part_num: String,
    pub color_id: i32,
    pub element_id: Option<String>,

    pub part_name: String,
    pub category_id: i32,
    pub category_name: String,

    pub color_name: String,
    pub color_rgb: String,
    pub color_is_trans: bool,

    pub remote_image_url: Option<String>,
    pub local_image_path: Option<String>,

    pub quantity: i32,
    pub spare: i32,
    pub built_quantity: i32,
    pub listed: bool,
}

#[derive(Debug, Clone, sqlx::FromRow)]
pub struct DbCompleteUserSet {
    pub set_num: String,

    pub name: String,
    pub year: i32,
    pub theme_id: i32,
    pub theme_name: String,
    pub num_parts: i32,

    pub remote_image_url: Option<String>,
    pub local_image_path: Option<String>,

    pub status: String,
    pub added_at: String,
    #[allow(dead_code)]
    pub started_at: Option<String>,
    #[allow(dead_code)]
    pub completed_at: Option<String>,

    pub built_quantity: i32,
    #[allow(dead_code)]
    pub total_quantity: i32,
    pub pick_count: i64,
    pub item_count: i64,
    pub images_pending: i64,
}
