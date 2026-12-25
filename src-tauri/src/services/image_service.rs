use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use anyhow::{bail, Context, Result};
use futures::stream::{self, StreamExt};
use reqwest::Client;
use tokio::fs;

use crate::database::repositories_bundle::Repositories;
use crate::dto::ImageProgress;

#[derive(Clone)]
pub struct ImageService {
    client: Client,
    root: PathBuf,
    repos: Repositories,
}

enum ImageJob {
    SetImage {
        set_num: String,
        url: String,
        path: PathBuf,
    },
    PartImage {
        part_num: String,
        color_id: u32,
        url: String,
        path: PathBuf,
    },
}

fn sanitize_component(value: &str) -> String {
    let cleaned: String = value
        .chars()
        .map(|character| {
            if character.is_ascii_alphanumeric() || character == '-' || character == '_' {
                character
            } else {
                '_'
            }
        })
        .collect();
    if cleaned.is_empty() {
        "item".to_string()
    } else {
        cleaned
    }
}

fn extension_for_url(url: &str) -> &'static str {
    let path = url
        .split(['?', '#'])
        .next()
        .unwrap_or(url)
        .to_ascii_lowercase();
    if path.ends_with(".png") {
        "png"
    } else if path.ends_with(".webp") {
        "webp"
    } else {
        "jpg"
    }
}

impl ImageService {
    pub async fn new(repos: Repositories, root: PathBuf) -> Result<Self> {
        fs::create_dir_all(root.join("sets")).await?;
        fs::create_dir_all(root.join("parts")).await?;

        let client = Client::builder()
            .timeout(Duration::from_secs(35))
            .connect_timeout(Duration::from_secs(10))
            .user_agent("BrickUp/0.1")
            .build()
            .unwrap_or_else(|_| Client::new());

        Ok(Self {
            client,
            root,
            repos,
        })
    }

    pub fn root(&self) -> &Path {
        &self.root
    }

    async fn download_to(&self, url: &str, path: &Path) -> Result<()> {
        if fs::try_exists(path).await.unwrap_or(false) {
            return Ok(());
        }

        let response = self
            .client
            .get(url)
            .send()
            .await
            .context("Bildserver ist nicht erreichbar")?;
        let status = response.status();
        if !status.is_success() {
            bail!("Bildserver meldet Status {}", status.as_u16());
        }

        let bytes = response.bytes().await.context("Bilddaten konnten nicht gelesen werden")?;
        if bytes.is_empty() {
            bail!("Bilddatei ist leer");
        }

        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent).await?;
        }
        fs::write(path, &bytes)
            .await
            .with_context(|| format!("Bild konnte nicht gespeichert werden: {}", path.display()))?;

        Ok(())
    }

    async fn run_job(&self, job: ImageJob) -> Result<()> {
        match job {
            ImageJob::SetImage {
                set_num,
                url,
                path,
            } => {
                self.download_to(&url, &path).await?;
                self.repos
                    .sets
                    .update_image_path(&set_num, path.to_string_lossy().as_ref())
                    .await?;
            }
            ImageJob::PartImage {
                part_num,
                color_id,
                url,
                path,
            } => {
                self.download_to(&url, &path).await?;
                self.repos
                    .variants
                    .update_image_path(&part_num, color_id, path.to_string_lossy().as_ref())
                    .await?;
            }
        }
        Ok(())
    }

    /// Lädt alle fehlenden Set- und Teilebilder eines Sets herunter.
    /// Jeder Fortschritt wird über den Callback gemeldet. Gibt die Anzahl der Aufgaben zurück.
    pub async fn cache_missing_for_set(
        &self,
        set_num: &str,
        on_progress: Arc<dyn Fn(ImageProgress) + Send + Sync>,
    ) -> Result<u32> {
        let mut jobs = Vec::new();

        if let Some(set) = self.repos.sets.get(set_num).await? {
            if set.local_image_path.is_none() {
                if let Some(url) = set
                    .remote_image_url
                    .clone()
                    .filter(|url| !url.trim().is_empty())
                {
                    let path = self
                        .root
                        .join("sets")
                        .join(format!("{}.{}", sanitize_component(set_num), extension_for_url(&url)));
                    jobs.push(ImageJob::SetImage {
                        set_num: set_num.to_string(),
                        url,
                        path,
                    });
                }
            }
        }

        for variant in self.repos.variants.find_pending_for_set(set_num).await? {
            if let Some(url) = variant
                .remote_image_url
                .clone()
                .filter(|url| !url.trim().is_empty())
            {
                let path = self.root.join("parts").join(format!(
                    "{}_{}.{}",
                    sanitize_component(&variant.part_num),
                    variant.color_id,
                    extension_for_url(&url)
                ));
                jobs.push(ImageJob::PartImage {
                    part_num: variant.part_num,
                    color_id: variant.color_id,
                    url,
                    path,
                });
            }
        }

        let total = jobs.len() as u32;
        let progress = Arc::new(Mutex::new(ImageProgress {
            set_num: set_num.to_string(),
            total,
            done: 0,
            failed: 0,
            finished: total == 0,
        }));

        if let Ok(snapshot) = progress.lock() {
            on_progress(snapshot.clone());
        }

        let service = self.clone();
        stream::iter(jobs)
            .for_each_concurrent(8, |job| {
                let service = service.clone();
                let progress = progress.clone();
                let on_progress = on_progress.clone();
                async move {
                    let result = service.run_job(job).await;
                    if let Err(error) = &result {
                        eprintln!("Bild konnte nicht geladen werden: {error:#}");
                    }

                    let snapshot = {
                        let mut current = progress.lock().unwrap();
                        current.done += 1;
                        if result.is_err() {
                            current.failed += 1;
                        }
                        current.finished = current.done >= current.total;
                        current.clone()
                    };
                    on_progress(snapshot);
                }
            })
            .await;

        Ok(total)
    }
}
