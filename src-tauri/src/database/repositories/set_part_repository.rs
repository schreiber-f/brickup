use anyhow::Result;
use sqlx::{Sqlite, SqlitePool, Transaction};

use crate::database::models::{DbCompletePart, DbSetPart};

#[derive(Clone)]
pub struct SetPartRepository {
    pool: SqlitePool,
}

impl SetPartRepository {
    pub fn new(pool: &SqlitePool) -> Self {
        Self { pool: pool.clone() }
    }

    pub async fn replace_for_set(
        &self,
        set_num: &str,
        parts: &[DbSetPart],
        tx: &mut Transaction<'_, Sqlite>,
    ) -> Result<()> {
        sqlx::query("DELETE FROM set_parts WHERE set_num = ?;")
            .bind(set_num)
            .execute(&mut **tx)
            .await?;

        for part in parts {
            sqlx::query(
                r#"
                INSERT INTO set_parts (
                    set_num, part_num, color_id, element_id, quantity, is_spare
                )
                VALUES (?, ?, ?, ?, ?, ?);
                "#,
            )
            .bind(set_num)
            .bind(&part.part_num)
            .bind(part.color_id)
            .bind(&part.element_id)
            .bind(part.quantity)
            .bind(part.is_spare)
            .execute(&mut **tx)
            .await?;
        }

        Ok(())
    }

    pub async fn quantities_for_variant(
        &self,
        set_num: &str,
        part_num: &str,
        color_id: u32,
    ) -> Result<(i64, i64)> {
        let quantities = sqlx::query_as::<_, (i64, i64)>(
            r#"
            SELECT
                COALESCE(SUM(CASE WHEN is_spare = 0 THEN quantity ELSE 0 END), 0),
                COALESCE(SUM(CASE WHEN is_spare = 1 THEN quantity ELSE 0 END), 0)
            FROM set_parts
            WHERE set_num = ?
              AND part_num = ?
              AND color_id = ?;
            "#,
        )
        .bind(set_num)
        .bind(part_num)
        .bind(color_id)
        .fetch_one(&self.pool)
        .await?;

        Ok(quantities)
    }

    pub async fn find_complete_for_set(&self, set_num: &str) -> Result<Vec<DbCompletePart>> {
        let parts = sqlx::query_as::<_, DbCompletePart>(
            r#"
            SELECT
                sp.set_num,
                sp.part_num,
                sp.color_id,
                MAX(sp.element_id) AS element_id,

                p.name AS part_name,
                p.category_id,
                p.category_name,

                c.name AS color_name,
                c.rgb AS color_rgb,
                c.is_trans AS color_is_trans,

                pv.remote_image_url,
                pv.local_image_path,

                CAST(COALESCE(SUM(CASE WHEN sp.is_spare = 0 THEN sp.quantity ELSE 0 END), 0) AS INTEGER) AS quantity,
                CAST(COALESCE(SUM(CASE WHEN sp.is_spare = 1 THEN sp.quantity ELSE 0 END), 0) AS INTEGER) AS spare,
                CAST(COALESCE(SUM(COALESCE(upp.built_quantity, 0)), 0) AS INTEGER) AS built_quantity,
                MAX(CASE WHEN pl.part_num IS NOT NULL THEN 1 ELSE 0 END) AS listed

            FROM set_parts sp

            JOIN parts p
                ON p.part_num = sp.part_num

            JOIN part_variants pv
                ON pv.part_num = sp.part_num
               AND pv.color_id = sp.color_id

            JOIN colors c
                ON c.id = sp.color_id

            LEFT JOIN user_part_progress upp
                ON upp.set_num = sp.set_num
               AND upp.part_num = sp.part_num
               AND upp.color_id = sp.color_id
               AND upp.is_spare = sp.is_spare

            LEFT JOIN pick_list_items pl
                ON pl.set_num = sp.set_num
               AND pl.part_num = sp.part_num
               AND pl.color_id = sp.color_id

            WHERE sp.set_num = ?

            GROUP BY sp.set_num, sp.part_num, sp.color_id
            ORDER BY p.name COLLATE NOCASE, c.name COLLATE NOCASE;
            "#,
        )
        .bind(set_num)
        .fetch_all(&self.pool)
        .await?;

        Ok(parts)
    }
}
