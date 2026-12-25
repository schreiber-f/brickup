use anyhow::Result;
use sqlx::{Sqlite, SqlitePool, Transaction};

#[derive(Clone)]
pub struct UserPartProgressRepository {
    pool: SqlitePool,
}

impl UserPartProgressRepository {
    pub fn new(pool: &SqlitePool) -> Self {
        Self { pool: pool.clone() }
    }

    pub async fn replace_for_variant(
        &self,
        set_num: &str,
        part_num: &str,
        color_id: u32,
        entries: &[(bool, i64)],
        tx: &mut Transaction<'_, Sqlite>,
    ) -> Result<()> {
        sqlx::query(
            r#"
            DELETE FROM user_part_progress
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

        for (is_spare, built_quantity) in entries {
            if *built_quantity <= 0 {
                continue;
            }
            sqlx::query(
                r#"
                INSERT INTO user_part_progress (
                    set_num, part_num, color_id, is_spare, built_quantity
                )
                VALUES (?, ?, ?, ?, ?);
                "#,
            )
            .bind(set_num)
            .bind(part_num)
            .bind(color_id)
            .bind(*is_spare)
            .bind(*built_quantity)
            .execute(&mut **tx)
            .await?;
        }

        Ok(())
    }

    pub async fn reset_for_variant(
        &self,
        set_num: &str,
        part_num: &str,
        color_id: u32,
        tx: &mut Transaction<'_, Sqlite>,
    ) -> Result<()> {
        sqlx::query(
            r#"
            DELETE FROM user_part_progress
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

    pub async fn reset_for_set(
        &self,
        set_num: &str,
        tx: &mut Transaction<'_, Sqlite>,
    ) -> Result<()> {
        sqlx::query("DELETE FROM user_part_progress WHERE set_num = ?;")
            .bind(set_num)
            .execute(&mut **tx)
            .await?;

        Ok(())
    }

    #[allow(dead_code)]
    pub fn pool(&self) -> &SqlitePool {
        &self.pool
    }
}
