# No version here -- the connection string is added by hand in Step 15 so it
# never appears in chat, shell history, or Terraform state diffs.
resource "google_secret_manager_secret" "database_url" {
  project   = google_project.this.project_id
  secret_id = "database-url"

  replication {
    auto {}
  }

  lifecycle {
    prevent_destroy = true
  }

  depends_on = [google_project_service.this]
}
