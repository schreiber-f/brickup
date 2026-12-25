use crate::services::{
    image_service::ImageService, import_service::ImportService, part_service::PartService,
    pick_list_service::PickListService, set_service::SetService, user_set_service::UserSetService,
};

#[derive(Clone)]
pub struct AppState {
    pub set_service: SetService,
    pub import_service: ImportService,
    pub image_service: ImageService,
    pub part_service: PartService,
    pub user_set_service: UserSetService,
    pub pick_list_service: PickListService,
    pub api_key_configured: bool,
}
