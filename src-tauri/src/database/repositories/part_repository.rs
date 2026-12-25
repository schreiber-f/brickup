use anyhow::Result;
use sqlx::{Sqlite, SqlitePool, Transaction};

use crate::database::models::DbPart;

#[derive(Clone)]
pub struct PartRepository {
    pool: SqlitePool,
}

impl PartRepository {
    pub fn new(pool: &SqlitePool) -> Self {
        Self { pool: pool.clone() }
    }

    #[allow(dead_code)]
    pub async fn get(&self, part_num: &str) -> Result<Option<DbPart>> {
        let part = sqlx::query_as::<_, DbPart>(
            r#"
            SELECT *
            FROM parts
            WHERE part_num = ?;
            "#,
        )
        .bind(part_num)
        .fetch_optional(&self.pool)
        .await?;

        Ok(part)
    }

    pub async fn upsert_many(
        &self,
        parts: &[DbPart],
        tx: &mut Transaction<'_, Sqlite>,
    ) -> Result<()> {
        for part in parts {
            sqlx::query(
                r#"
                INSERT INTO parts (
                    part_num, name, category_id, category_name
                )
                VALUES (?, ?, ?, ?)

                ON CONFLICT(part_num)
                DO UPDATE SET
                    name = excluded.name,
                    category_id = excluded.category_id,
                    category_name = excluded.category_name;
                "#,
            )
            .bind(&part.part_num)
            .bind(&part.name)
            .bind(part.category_id)
            .bind(&part.category_name)
            .execute(&mut **tx)
            .await?;
        }

        Ok(())
    }
}
