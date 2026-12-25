use anyhow::Result;
use sqlx::SqlitePool;

pub const SCHEMA_VERSION: i64 = 2;

pub async fn initialize(pool: &SqlitePool) -> Result<()> {
    let version: i64 = sqlx::query_scalar("PRAGMA user_version")
        .fetch_one(pool)
        .await?;
    let sets_table_exists: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'sets'",
    )
    .fetch_one(pool)
    .await?;

    if sets_table_exists > 0 && version < SCHEMA_VERSION {
        drop_tables(pool).await?;
    }

    initialize_sets(pool).await?;
    initialize_parts(pool).await?;
    initialize_colors(pool).await?;
    initialize_part_variants(pool).await?;
    initialize_set_parts(pool).await?;
    initialize_user_sets(pool).await?;
    initialize_user_part_progress(pool).await?;
    initialize_pick_list(pool).await?;

    sqlx::query(&format!("PRAGMA user_version = {SCHEMA_VERSION}"))
        .execute(pool)
        .await?;

    Ok(())
}

async fn initialize_sets(pool: &SqlitePool) -> Result<()> {
    sqlx::query(
        r#"
    CREATE TABLE IF NOT EXISTS sets (
        set_num TEXT PRIMARY KEY,

        name TEXT NOT NULL,
        year INTEGER NOT NULL,
        theme_id INTEGER NOT NULL,
        theme_name TEXT NOT NULL DEFAULT '',
        num_parts INTEGER NOT NULL,

        remote_image_url TEXT,
        local_image_path TEXT,

        set_url TEXT NOT NULL DEFAULT '',
        last_modified TEXT NOT NULL DEFAULT ''
    );
    "#,
    )
    .execute(pool)
    .await?;

    Ok(())
}

async fn initialize_parts(pool: &SqlitePool) -> Result<()> {
    sqlx::query(
        r#"
    CREATE TABLE IF NOT EXISTS parts (
        part_num TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        category_id INTEGER NOT NULL,
        category_name TEXT NOT NULL DEFAULT ''
    );
    "#,
    )
    .execute(pool)
    .await?;

    Ok(())
}

async fn initialize_colors(pool: &SqlitePool) -> Result<()> {
    sqlx::query(
        r#"
    CREATE TABLE IF NOT EXISTS colors (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        rgb TEXT NOT NULL,
        is_trans INTEGER NOT NULL
    );
    "#,
    )
    .execute(pool)
    .await?;

    Ok(())
}

async fn initialize_part_variants(pool: &SqlitePool) -> Result<()> {
    sqlx::query(
        r#"
    CREATE TABLE IF NOT EXISTS part_variants (
        part_num TEXT NOT NULL,
        color_id INTEGER NOT NULL,

        element_id TEXT,
        remote_image_url TEXT,
        local_image_path TEXT,

        PRIMARY KEY(part_num, color_id),

        FOREIGN KEY(part_num)
            REFERENCES parts(part_num),

        FOREIGN KEY(color_id)
            REFERENCES colors(id)
    );
    CREATE INDEX IF NOT EXISTS idx_part_variants_color
    ON part_variants(color_id);
    "#,
    )
    .execute(pool)
    .await?;

    Ok(())
}

async fn initialize_set_parts(pool: &SqlitePool) -> Result<()> {
    sqlx::query(
        r#"
    CREATE TABLE IF NOT EXISTS set_parts (
        set_num TEXT NOT NULL,
        part_num TEXT NOT NULL,
        color_id INTEGER NOT NULL,
        element_id TEXT,

        quantity INTEGER NOT NULL,
        is_spare INTEGER NOT NULL,

        PRIMARY KEY(set_num, part_num, color_id, is_spare),

        FOREIGN KEY(set_num)
            REFERENCES sets(set_num) ON DELETE CASCADE,

        FOREIGN KEY(part_num, color_id)
            REFERENCES part_variants(part_num, color_id)
    );
    CREATE INDEX IF NOT EXISTS idx_set_parts_set
    ON set_parts(set_num);
    CREATE INDEX IF NOT EXISTS idx_set_parts_variant
    ON set_parts(part_num, color_id);
    "#,
    )
    .execute(pool)
    .await?;

    Ok(())
}

async fn initialize_user_sets(pool: &SqlitePool) -> Result<()> {
    sqlx::query(
        r#"
    CREATE TABLE IF NOT EXISTS user_sets (
        set_num TEXT PRIMARY KEY,

        status TEXT NOT NULL,
        added_at TEXT NOT NULL,
        started_at TEXT,
        completed_at TEXT,

        FOREIGN KEY(set_num)
            REFERENCES sets(set_num) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_user_sets_status
    ON user_sets(status);
    "#,
    )
    .execute(pool)
    .await?;

    Ok(())
}

async fn initialize_user_part_progress(pool: &SqlitePool) -> Result<()> {
    sqlx::query(
        r#"
    CREATE TABLE IF NOT EXISTS user_part_progress (
        set_num TEXT NOT NULL,
        part_num TEXT NOT NULL,
        color_id INTEGER NOT NULL,
        is_spare INTEGER NOT NULL,

        built_quantity INTEGER NOT NULL DEFAULT 0,

        PRIMARY KEY(set_num, part_num, color_id, is_spare),

        FOREIGN KEY(set_num)
            REFERENCES user_sets(set_num) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_progress_variant
    ON user_part_progress(set_num, part_num, color_id);
    "#,
    )
    .execute(pool)
    .await?;

    Ok(())
}

async fn initialize_pick_list(pool: &SqlitePool) -> Result<()> {
    sqlx::query(
        r#"
    CREATE TABLE IF NOT EXISTS pick_list_items (
        set_num TEXT NOT NULL,
        part_num TEXT NOT NULL,
        color_id INTEGER NOT NULL,
        added_at TEXT NOT NULL,

        PRIMARY KEY(set_num, part_num, color_id),

        FOREIGN KEY(set_num)
            REFERENCES user_sets(set_num) ON DELETE CASCADE
    );
    "#,
    )
    .execute(pool)
    .await?;

    Ok(())
}

pub async fn drop_tables(pool: &SqlitePool) -> Result<()> {
    for table in [
        "pick_list_items",
        "user_part_progress",
        "user_sets",
        "set_parts",
        "part_variants",
        "colors",
        "parts",
        "sets",
    ] {
        sqlx::query(&format!("DROP TABLE IF EXISTS {table};"))
            .execute(pool)
            .await?;
    }
    Ok(())
}

pub async fn cleanup(pool: &SqlitePool) -> Result<()> {
    for table in [
        "pick_list_items",
        "user_part_progress",
        "user_sets",
        "set_parts",
        "part_variants",
        "colors",
        "parts",
        "sets",
    ] {
        sqlx::query(&format!("DELETE FROM {table};"))
            .execute(pool)
            .await?;
    }
    Ok(())
}

pub async fn reset(pool: &SqlitePool) -> Result<()> {
    cleanup(pool).await?;
    initialize(pool).await?;
    Ok(())
}

pub async fn recreate(pool: &SqlitePool) -> Result<()> {
    drop_tables(pool).await?;
    initialize(pool).await?;
    Ok(())
}
