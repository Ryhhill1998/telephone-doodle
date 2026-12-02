# --- Cloud Run runtime service account: only reads the one secret it needs ---

resource "google_service_account" "runtime" {
  project      = google_project.this.project_id
  account_id   = "doodle-api-runtime"
  display_name = "Telephone Doodle API (Cloud Run runtime)"
}

resource "google_secret_manager_secret_iam_member" "runtime_secret_accessor" {
  project   = google_project.this.project_id
  secret_id = google_secret_manager_secret.database_url.secret_id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.runtime.email}"
}

# --- GitHub Actions deploy service account: push image, deploy Cloud Run and ---
# --- Hosting, and impersonate the runtime service account. No keys: WIF only. ---

resource "google_service_account" "deploy" {
  project      = google_project.this.project_id
  account_id   = "doodle-deploy"
  display_name = "Telephone Doodle GitHub Actions deploy"
}

resource "google_project_iam_member" "deploy_registry_writer" {
  project = google_project.this.project_id
  role    = "roles/artifactregistry.writer"
  member  = "serviceAccount:${google_service_account.deploy.email}"
}

resource "google_project_iam_member" "deploy_run_developer" {
  project = google_project.this.project_id
  role    = "roles/run.developer"
  member  = "serviceAccount:${google_service_account.deploy.email}"
}

resource "google_project_iam_member" "deploy_hosting_admin" {
  project = google_project.this.project_id
  role    = "roles/firebasehosting.admin"
  member  = "serviceAccount:${google_service_account.deploy.email}"
}

resource "google_service_account_iam_member" "deploy_acts_as_runtime" {
  service_account_id = google_service_account.runtime.name
  role               = "roles/iam.serviceAccountUser"
  member             = "serviceAccount:${google_service_account.deploy.email}"
}

# --- Workload Identity Federation: GitHub Actions proves who it is with a ---
# --- short-lived OIDC token, scoped to this repo and the main branch only. ---

resource "google_iam_workload_identity_pool" "github" {
  project                   = google_project.this.project_id
  workload_identity_pool_id = "github-pool"
  display_name              = "GitHub Actions"
}

resource "google_iam_workload_identity_pool_provider" "github" {
  project                            = google_project.this.project_id
  workload_identity_pool_id          = google_iam_workload_identity_pool.github.workload_identity_pool_id
  workload_identity_pool_provider_id = "github-provider"
  display_name                       = "GitHub"

  attribute_mapping = {
    "google.subject"       = "assertion.sub"
    "attribute.repository" = "assertion.repository"
    "attribute.ref"        = "assertion.ref"
  }

  attribute_condition = "assertion.repository == \"${var.github_repo}\" && assertion.ref == \"refs/heads/main\""

  oidc {
    issuer_uri = "https://token.actions.githubusercontent.com"
  }
}

resource "google_service_account_iam_member" "deploy_wif_binding" {
  service_account_id = google_service_account.deploy.name
  role               = "roles/iam.workloadIdentityUser"
  member             = "principalSet://iam.googleapis.com/${google_iam_workload_identity_pool.github.name}/attribute.repository/${var.github_repo}"
}
