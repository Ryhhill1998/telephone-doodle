# iam.googleapis.com and cloudresourcemanager.googleapis.com are required by
# iam.tf's service accounts and IAM bindings; monitoring.googleapis.com backs
# budget.tf's email notification channel; cloudbilling.googleapis.com backs
# budget.tf's billing_account lookup (the google provider's
# user_project_override routes that lookup's quota through this project).
locals {
  apis = [
    "run.googleapis.com",
    "artifactregistry.googleapis.com",
    "secretmanager.googleapis.com",
    "iamcredentials.googleapis.com",
    "sts.googleapis.com",
    "firebase.googleapis.com",
    "firebasehosting.googleapis.com",
    "billingbudgets.googleapis.com",
    "iam.googleapis.com",
    "cloudresourcemanager.googleapis.com",
    "monitoring.googleapis.com",
    "cloudbilling.googleapis.com",
  ]
}

resource "google_project_service" "this" {
  for_each = toset(local.apis)

  project                    = google_project.this.project_id
  service                    = each.value
  disable_dependent_services = false
  disable_on_destroy         = false
}
