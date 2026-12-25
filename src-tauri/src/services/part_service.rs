use anyhow::Result;

use crate::database::models::DbCompletePart;
use crate::database::repositories_bundle::Repositories;

#[derive(Clone)]
pub struct PartService {
    repos: Repositories,
}

impl PartService {
    pub fn new(repos: Repositories) -> Self {
        Self { repos }
    }

    pub async fn get_for_set(&self, set_num: &str) -> Result<Vec<DbCompletePart>> {
        self.repos.set_parts.find_complete_for_set(set_num).await
    }
}
