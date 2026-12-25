use anyhow::Result;
use sqlx::{Sqlite, SqlitePool, Transaction};

#[derive(Clone)]
pub struct PickListRepository {
    #[allow(dead_code)]
    pool: SqlitePool,
}

impl PickListRepository {
    pub fn new(pool: &SqlitePool) -> Self {
        Self { pool: pool.clone() }
    }

    pub async fn insert_item(
        &self,
        set_num: &str,
        part_num: &str,
        color_id: u32,
        added_at: &str,
        tx: &mut Transaction<'_, Sqlite>,
    ) -> Result<()> {
        sqlx::query(
            r#"
            INSERT INTO pick_list_items (set_num, part_num, color_id, added_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(set_num, part_num, color_id) DO NOTHING;
            "#,
        )
        .bind(set_num)
        .bind(part_num)
        .bind(color_id)
        .bind(added_at)
        .execute(&mut **tx)
        .await?;

        Ok(())
    }

    pub async fn remove_item(
        &self,
        set_num: &str,
        part_num: &str,
        color_id: u32,
        tx: &mut Transaction<'_, Sqlite>,
    ) -> Result<()> {
        sqlx::query(
            r#"
            DELETE FROM pick_list_items
            WHERE set_num = ?
              AND part_num = ?
              AND color_id = ?;
            "#,
        )
        .bind(set_num)
        .bind(part_num)
        .bind(color_id)
        .execute(&mut **tx)
        .await?;

        Ok(())
    }

    pub async fn clear_for_set(
        &self,
        set_num: &str,
        tx: &mut Transaction<'_, Sqlite>,
    ) -> Result<()> {
        sqlx::query("DELETE FROM pick_list_items WHERE set_num = ?;")
            .bind(set_num)
            .execute(&mut **tx)
            .await?;

        Ok(())
    }
}
