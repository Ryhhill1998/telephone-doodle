resource "google_firebase_project" "this" {
  provider = google-beta
  project  = google_project.this.project_id

  depends_on = [google_project_service.this]
}

resource "google_firebase_hosting_site" "this" {
  provider = google-beta
  project  = google_project.this.project_id
  site_id  = var.project_id

  depends_on = [google_firebase_project.this]
}
