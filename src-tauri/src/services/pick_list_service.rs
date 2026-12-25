use anyhow::{bail, Result};

use crate::database::database::Database;
use crate::database::repositories_bundle::Repositories;

#[derive(Clone)]
pub struct PickListService {
    repos: Repositories,
    database: Database,
}

impl PickListService {
    pub fn new(repos: Repositories, database: Database) -> Self {
        Self { repos, database }
    }

    pub async fn set_listed(
        &self,
        set_num: &str,
        part_num: &str,
        color_id: u32,
        listed: bool,
    ) -> Result<()> {
        let mut tx = self.database.pool().begin().await?;

        if listed {
            let (regular, spare) = self
                .repos
                .set_parts
                .quantities_for_variant(set_num, part_num, color_id)
                .await?;
            if regular + spare <= 0 {
                bail!("Dieses Teil gehört nicht zum Set.");
            }
            self.repos
                .pick_list
                .insert_item(
                    set_num,
                    part_num,
                    color_id,
                    &chrono::Utc::now().to_rfc3339(),
                    &mut tx,
                )
                .await?;
        } else {
            self.repos
                .pick_list
                .remove_item(set_num, part_num, color_id, &mut tx)
                .await?;
            self.repos
                .progress
                .reset_for_variant(set_num, part_num, color_id, &mut tx)
                .await?;
        }

        tx.commit().await?;
        Ok(())
    }

    /// Setzt die rausgesuchte Menge eines Teils. Zuerst werden reguläre Teile gezählt,
    /// danach Ersatzteile. Das Teil wird dabei automatisch auf die Suchliste gesetzt.
    pub async fn set_picked(
        &self,
        set_num: &str,
        part_num: &str,
        color_id: u32,
        quantity: i64,
    ) -> Result<()> {
        let (regular, spare) = self
            .repos
            .set_parts
            .quantities_for_variant(set_num, part_num, color_id)
            .await?;
        let total = regular + spare;
        if total <= 0 {
            bail!("Dieses Teil gehört nicht zum Set.");
        }

        let clamped = quantity.clamp(0, total);
        let regular_picked = clamped.min(regular);
        let spare_picked = (clamped - regular).max(0);

        let mut tx = self.database.pool().begin().await?;
        self.repos
            .pick_list
            .insert_item(
                set_num,
                part_num,
                color_id,
                &chrono::Utc::now().to_rfc3339(),
                &mut tx,
            )
            .await?;
        self.repos
            .progress
            .replace_for_variant(
                set_num,
                part_num,
                color_id,
                &[(false, regular_picked), (true, spare_picked)],
                &mut tx,
            )
            .await?;
        tx.commit().await?;

        Ok(())
    }

    pub async fn remove_item(&self, set_num: &str, part_num: &str, color_id: u32) -> Result<()> {
        self.set_listed(set_num, part_num, color_id, false).await
    }

    pub async fn clear(&self, set_num: &str) -> Result<()> {
        let mut tx = self.database.pool().begin().await?;
        self.repos
            .pick_list
            .clear_for_set(set_num, &mut tx)
            .await?;
        self.repos
            .progress
            .reset_for_set(set_num, &mut tx)
            .await?;
        tx.commit().await?;
        Ok(())
    }
}
