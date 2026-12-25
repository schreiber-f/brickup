use anyhow::Result;
use sqlx::{Sqlite, SqlitePool, Transaction};

use crate::database::models::{BuildStatus, DbCompleteUserSet};

#[derive(Clone)]
pub struct UserSetRepository {
    pool: SqlitePool,
}

impl UserSetRepository {
    pub fn new(pool: &SqlitePool) -> Self {
        Self { pool: pool.clone() }
    }

    pub async fn upsert_if_missing(
        &self,
        set_num: &str,
        status: BuildStatus,
        added_at: &str,
        tx: &mut Transaction<'_, Sqlite>,
    ) -> Result<()> {
        sqlx::query(
            r#"
            INSERT INTO user_sets (set_num, status, added_at, started_at, completed_at)
            VALUES (?, ?, ?, NULL, NULL)
            ON CONFLICT(set_num) DO NOTHING;
            "#,
        )
        .bind(set_num)
        .bind(status.as_str())
        .bind(added_at)
        .execute(&mut **tx)
        .await?;

        Ok(())
    }

    pub async fn exists(&self, set_num: &str) -> Result<bool> {
        let exists: i64 = sqlx::query_scalar(
            r#"
            SELECT EXISTS(
                SELECT 1 FROM user_sets WHERE set_num = ?
            );
            "#,
        )
        .bind(set_num)
        .fetch_one(&self.pool)
        .await?;

        Ok(exists == 1)
    }

    pub async fn update_status(
        &self,
        set_num: &str,
        status: BuildStatus,
        tx: &mut Transaction<'_, Sqlite>,
    ) -> Result<()> {
        sqlx::query("UPDATE user_sets SET status = ? WHERE set_num = ?;")
            .bind(status.as_str())
            .bind(set_num)
            .execute(&mut **tx)
            .await?;

        Ok(())
    }

    pub async fn delete_user_set(
        &self,
        set_num: &str,
        tx: &mut Transaction<'_, Sqlite>,
    ) -> Result<()> {
        sqlx::query("DELETE FROM user_sets WHERE set_num = ?;")
            .bind(set_num)
            .execute(&mut **tx)
            .await?;

        Ok(())
    }

    const COMPLETE_USER_SET_SELECT: &str = r#"
        SELECT
            us.set_num,
            s.name,
            s.year,
            s.theme_id,
            s.theme_name,
            s.num_parts,

            s.remote_image_url,
            s.local_image_path,

            us.status,
            us.added_at,
            us.started_at,
            us.completed_at,

            CAST(COALESCE((
                SELECT SUM(upp.built_quantity)
                FROM user_part_progress upp
                WHERE upp.set_num = us.set_num
            ), 0) AS INTEGER) AS built_quantity,

            CAST(COALESCE((
                SELECT SUM(sp.quantity)
                FROM set_parts sp
                WHERE sp.set_num = us.set_num
            ), 0) AS INTEGER) AS total_quantity,

            (
                SELECT COUNT(*)
                FROM pick_list_items pl
                WHERE pl.set_num = us.set_num
            ) AS pick_count,

            (
                SELECT COUNT(*)
                FROM (
                    SELECT DISTINCT sp.part_num, sp.color_id
                    FROM set_parts sp
                    WHERE sp.set_num = us.set_num
                )
            ) AS item_count,

            (
                (
                    SELECT COUNT(DISTINCT pv.part_num || ':' || pv.color_id)
                    FROM part_variants pv
                    JOIN set_parts sp
                        ON sp.part_num = pv.part_num
                       AND sp.color_id = pv.color_id
                    WHERE sp.set_num = us.set_num
                      AND pv.local_image_path IS NULL
                      AND pv.remote_image_url IS NOT NULL
                      AND pv.remote_image_url <> ''
                )
                +
                (
                    SELECT CASE
                        WHEN s.local_image_path IS NULL
                         AND s.remote_image_url IS NOT NULL
                         AND s.remote_image_url <> ''
                        THEN 1 ELSE 0
                    END
                )
            ) AS images_pending

        FROM user_sets us
        JOIN sets s ON s.set_num = us.set_num
    "#;

    pub async fn get_complete(&self, set_num: &str) -> Result<Option<DbCompleteUserSet>> {
        let sql = format!(
            "{} WHERE us.set_num = ?;",
            Self::COMPLETE_USER_SET_SELECT
        );
        let result = sqlx::query_as::<_, DbCompleteUserSet>(&sql)
            .bind(set_num)
            .fetch_optional(&self.pool)
            .await?;

        Ok(result)
    }

    pub async fn get_all_complete(&self) -> Result<Vec<DbCompleteUserSet>> {
        let sql = format!(
            "{} ORDER BY us.added_at DESC, s.name COLLATE NOCASE ASC;",
            Self::COMPLETE_USER_SET_SELECT
        );
        let sets = sqlx::query_as::<_, DbCompleteUserSet>(&sql)
            .fetch_all(&self.pool)
            .await?;

        Ok(sets)
    }
}
