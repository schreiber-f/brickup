use anyhow::Result;
use sqlx::{Sqlite, SqlitePool, Transaction};

use crate::database::models::DbPartVariant;

#[derive(Clone)]
pub struct PartVariantRepository {
    pool: SqlitePool,
}

impl PartVariantRepository {
    pub fn new(pool: &SqlitePool) -> Self {
        Self { pool: pool.clone() }
    }

    pub async fn upsert_many(
        &self,
        variants: &[DbPartVariant],
        tx: &mut Transaction<'_, Sqlite>,
    ) -> Result<()> {
        for variant in variants {
            sqlx::query(
                r#"
                INSERT INTO part_variants (
                    part_num, color_id, element_id,
                    remote_image_url, local_image_path
                )
                VALUES (?, ?, ?, ?, ?)

                ON CONFLICT(part_num, color_id)
                DO UPDATE SET
                    element_id = COALESCE(excluded.element_id, part_variants.element_id),
                    remote_image_url = COALESCE(excluded.remote_image_url, part_variants.remote_image_url),
                    local_image_path = COALESCE(part_variants.local_image_path, excluded.local_image_path);
                "#,
            )
            .bind(&variant.part_num)
            .bind(variant.color_id)
            .bind(&variant.element_id)
            .bind(&variant.remote_image_url)
            .bind(&variant.local_image_path)
            .execute(&mut **tx)
            .await?;
        }

        Ok(())
    }

    pub async fn find_pending_for_set(&self, set_num: &str) -> Result<Vec<DbPartVariant>> {
        let variants = sqlx::query_as::<_, DbPartVariant>(
            r#"
            SELECT DISTINCT
                pv.part_num,
                pv.color_id,
                pv.element_id,
                pv.remote_image_url,
                pv.local_image_path
            FROM part_variants pv
            JOIN set_parts sp
                ON sp.part_num = pv.part_num
               AND sp.color_id = pv.color_id
            WHERE sp.set_num = ?
              AND pv.local_image_path IS NULL
              AND pv.remote_image_url IS NOT NULL
              AND pv.remote_image_url <> '';
            "#,
        )
        .bind(set_num)
        .fetch_all(&self.pool)
        .await?;

        Ok(variants)
    }

    pub async fn update_image_path(
        &self,
        part_num: &str,
        color_id: u32,
        path: &str,
    ) -> Result<()> {
        sqlx::query(
            r#"
            UPDATE part_variants
            SET local_image_path = ?
            WHERE part_num = ?
              AND color_id = ?;
            "#,
        )
        .bind(path)
        .bind(part_num)
        .bind(color_id)
        .execute(&self.pool)
        .await?;

        Ok(())
    }
}
